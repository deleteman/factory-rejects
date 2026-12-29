import { describe, expect, it } from 'vitest';
import type { RoomPiece } from '../../content/room-schema';
import { testContent } from '../../content/test-content';
import type { SimulationCommand } from '../commands';
import { damageEnemy } from '../enemies/enemy-damage';
import type { SimulationEvent } from '../events';
import type { EnemyState, PuddleState } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt, RIGHT, shooter, STILL } from '../test-shooter';

const FAR = { x: 600, y: 340 };

const puddleAt = (kind: string, x: number, extra: Partial<PuddleState> = {}): PuddleState => ({
  ...{ id: 90, kind, size: 'large', position: { x, y: 180 }, height: 0, ticks: 0, by: 0 },
  ...extra,
});

/** Una partida con el jugador lejos, y una Rat clavada en (200, 180). */
function game({ health = 1000, room = {} }: { health?: number; room?: object } = {}) {
  const base = shooter({}, room);
  base.player.position = { ...FAR };
  const rat = ratAt(1, 200, health);
  base.state.enemies.alive = [rat];
  const content = { ...testContent, room: { ...testContent.room, ...room } };
  /** Avanza, sin que la Rat se mueva de su lugar. */
  const hold = (
    ticks: number,
    extra: Partial<Extract<SimulationCommand, { type: 'control' }>> = {},
  ) => {
    const all: SimulationEvent[] = [];
    const command: SimulationCommand = {
      ...{ type: 'control', playerId: 0, move: STILL, aim: STILL, jump: false, shoot: false },
      ...{ swap: null, throw: false, replace: false, mark: false, ...extra },
    };
    for (let tick = 0; tick < ticks; tick++) {
      for (const enemy of base.state.enemies.alive) enemy.position = { x: 200, y: 180 };
      all.push(...stepSimulation(base.state, [command], content));
    }
    return all;
  };
  const kill = (enemy: EnemyState = rat, puddle: { kind: string; by: 0 } | null = null) =>
    damageEnemy(
      base.state,
      enemy,
      { damage: 9999, push: null, by: null, from: null, puddle },
      content,
    );
  return { ...base, rat, hold, kill, content };
}

describe('quién deja un charco', () => {
  const shootRat = (weapon: string[], ticks = 30) => {
    const shot = shooter({ weapon });
    shot.player.safeTicks = 1_000_000;
    shot.state.enemies.alive = [ratAt(0, 200)];
    shot.fire();
    shot.step(ticks);
    return shot.state;
  };

  it('la lava que mata lo deja en el lugar, y es de quien tiró', () => {
    expect(shootRat(['lava']).puddles.active).toMatchObject([
      { kind: 'lava', size: 'small', height: 0, by: 0 },
    ]);
  });

  it('el ácido que mata después de unos segundos también', () => {
    const { enemies, puddles } = shootRat(['acid'], 200);
    expect(enemies.alive).toEqual([]);
    expect(puddles.active).toMatchObject([{ kind: 'acid', by: 0 }]);
  });

  it('un disparo que no mata, o una muerte sin ácido ni lava, no', () => {
    expect(shootRat(['nail', 'nail']).puddles.active).toEqual([]);
    expect(shootRat(['acid']).puddles.active).toEqual([]);
  });

  it('un enemigo corroído lo deja aunque lo remate otra cosa', () => {
    const { state, fire, step, player } = shooter({ weapon: ['acid'] });
    player.safeTicks = 1_000_000;
    state.enemies.alive = [ratAt(0, 200)];
    fire();
    step(12);
    const [rat] = state.enemies.alive;
    if (!rat) throw new Error('murió antes');
    expect(rat.corrosion).not.toBeNull();
    const blow = { damage: 99, push: null, by: null, from: null, puddle: null };
    damageEnemy(state, rat, blow, testContent);
    expect(state.puddles.active).toMatchObject([{ kind: 'acid', by: 0 }]);
  });

  it('también si lo aplastan', () => {
    const { state, fire, step, player } = shooter({ weapon: ['acid'] });
    player.safeTicks = 1_000_000;
    state.enemies.alive = [ratAt(0, 200)];
    fire();
    step(12);
    const [rat] = state.enemies.alive;
    if (!rat) throw new Error('murió antes');
    Object.assign(player, { position: { ...rat.position }, height: 25 });
    player.motion = { type: 'falling', ticks: 5, from: 40 };
    step(10);
    expect(state.enemies.alive).toEqual([]);
    expect(state.puddles.active).toMatchObject([{ kind: 'acid' }]);
  });

  it('si la lava mata a un corroído, es de lava', () => {
    const { state, kill, rat } = game();
    rat.corrosion = {
      ...{ damage: 5, bitesLeft: 2, nextBite: 30 },
      source: {
        shot: 0,
        step: 0,
        height: 0,
        overCovers: false,
        overPlatforms: false,
        facing: RIGHT,
      },
    };
    kill(rat, { kind: 'lava', by: 0 });
    expect(state.puddles.active).toMatchObject([{ kind: 'lava' }]);
  });

  it('avisa cuando aparece', () => {
    const { kill, rat } = game();
    expect(kill(rat, { kind: 'lava', by: 0 }).events.at(-1)).toMatchObject({
      ...{ type: 'puddleLeft', kind: 'lava', position: { x: 200, y: 180 } },
    });
  });
});

describe('el lugar', () => {
  const area = { x: 100, y: 100, width: 200, height: 100 };
  const platforms = { height: 24, cells: [], areas: [area] };

  it('sobre una plataforma no se sale del borde', () => {
    const { state, kill, rat } = game({ room: { platforms } });
    Object.assign(rat, { position: { x: 299, y: 199 }, height: 24 });
    kill(rat, { kind: 'lava', by: 0 });
    expect(state.puddles.active).toMatchObject([
      { height: 24, position: { x: 300 - 13, y: 200 - 8 } },
    ]);
  });

  it('el de arriba no toca al que pasa por abajo', () => {
    const { state, hold, rat } = game({ room: { platforms } });
    state.puddles.active = [puddleAt('lava', 200, { height: 24 })];
    rat.height = 0;
    hold(6);
    expect(rat.health).toBe(1000);
  });

  it('el de quien muere en un brinco queda en el piso', () => {
    const { state, kill, rat } = game();
    rat.height = 20;
    kill(rat, { kind: 'lava', by: 0 });
    expect(state.puddles.active).toMatchObject([{ height: 0 }]);
  });

  it('si se rompe la caja que tenía debajo, cae', () => {
    const cover: RoomPiece = {
      ...{ sprite: 'caja', x: 200, y: 188, top: 16 },
      footprint: { x: 184, y: 172, width: 32, height: 16 },
    };
    const { state, hold } = game({ room: { covers: [cover] } });
    state.enemies.alive = [];
    state.puddles.active = [puddleAt('lava', 200, { height: 16 })];
    hold(1);
    expect(state.puddles.active).toMatchObject([{ height: 16 }]);
    state.covers = [{ index: 0, health: 0, fuse: null, litBy: null }];
    hold(1);
    expect(state.puddles.active).toMatchObject([{ height: 0 }]);
  });
});

describe('cuánto dura y cuántos hay', () => {
  it.each([
    ['acid', 240],
    ['lava', 150],
  ])('el de %s dura %d pasos', (kind, ticks) => {
    const { state, hold } = game();
    state.enemies.alive = [];
    state.puddles.active = [puddleAt(kind, 200)];
    hold(ticks - 1);
    expect(state.puddles.active).toHaveLength(1);
    hold(1);
    expect(state.puddles.active).toEqual([]);
  });

  it('con 8, uno más apaga al más viejo', () => {
    const { state, kill } = game();
    state.enemies.alive = Array.from({ length: 9 }, (_, id) => ratAt(id, 40 + id * 60));
    for (const rat of [...state.enemies.alive]) kill(rat, { kind: 'lava', by: 0 });
    expect(state.puddles.active.map(({ position }) => position.x)).toEqual(
      Array.from({ length: 8 }, (_, id) => 100 + id * 60),
    );
  });
});

describe('a quién lastima', () => {
  it.each([
    ['acid', 10],
    ['lava', 40],
  ])('el de %s le saca %d por segundo a un enemigo', (kind, damage) => {
    const { state, hold, rat } = game();
    state.puddles.active = [puddleAt(kind, 200)];
    hold(60);
    expect(1000 - rat.health).toBeCloseTo(damage, 6);
  });

  it.each([
    ['acid', 5],
    ['lava', 12],
  ])('el de %s le saca %d por segundo a un jugador, aunque lo hayan dejado él', (kind, damage) => {
    const { state, hold, player } = game();
    state.enemies.alive = [];
    player.position = { x: 200, y: 180 };
    state.puddles.active = [puddleAt(kind, 200)];
    hold(60);
    expect(100 - player.health).toBeCloseTo(damage, 6);
  });

  it('no da ni respeta el medio segundo sin daño, y no empuja', () => {
    const { state, hold, player } = game();
    state.enemies.alive = [];
    player.position = { x: 200, y: 180 };
    state.puddles.active = [puddleAt('lava', 200)];
    player.safeTicks = 1000;
    const events = hold(60);
    expect(player.health).toBeCloseTo(88, 6);
    expect(player.safeTicks).toBe(940);
    expect(player.position).toEqual({ x: 200, y: 180 });
    expect(events).toContainEqual({ type: 'playerScalded', playerId: 0, kind: 'lava' });
  });

  it('puede tirar a un jugador', () => {
    const { state, hold, player } = game();
    state.enemies.alive = [];
    player.position = { x: 200, y: 180 };
    player.health = 1;
    state.puddles.active = [puddleAt('lava', 200)];
    expect(hold(10)).toContainEqual({ type: 'playerDown', playerId: 0 });
    expect(player.health).toBe(0);
  });

  it('dos encimados no suman: vale el más fuerte', () => {
    const { state, hold, rat } = game();
    state.puddles.active = [
      puddleAt('lava', 200),
      puddleAt('lava', 204, { id: 91 }),
      puddleAt('acid', 200, { id: 92 }),
    ];
    hold(60);
    expect(1000 - rat.health).toBeCloseTo(40, 6);
  });

  it('el daño es de quien lo dejó, y nunca es crítico', () => {
    const { state, hold } = game();
    state.puddles.active = [puddleAt('lava', 200, { by: 2 })];
    const dealt = hold(60).filter((event) => event.type === 'damageDealt');
    expect(dealt.length).toBeGreaterThan(0);
    expect(dealt.every(({ playerId, critical }) => playerId === 2 && !critical)).toBe(true);
  });

  it('quien muere por uno deja otro, del mismo dueño', () => {
    const { state, hold } = game({ health: 5 });
    state.puddles.active = [puddleAt('lava', 200, { by: 2 })];
    hold(12);
    expect(state.enemies.alive).toEqual([]);
    expect(state.puddles.active).toMatchObject([
      { id: 90 },
      { kind: 'lava', size: 'small', by: 2 },
    ]);
  });

  it('del borde para afuera no hace nada', () => {
    const { state, hold, rat } = game();
    state.puddles.active = [puddleAt('lava', 200 - 29)];
    hold(12);
    expect(rat.health).toBe(1000);
  });
});

describe('el ácido frena un 40%', () => {
  /** Cuánto avanza el jugador en un paso, corriendo hacia ese lado. */
  const advanced = (kind: string | null, extra: object = {}) => {
    const { state, player, hold } = game();
    state.enemies.alive = [];
    Object.assign(player, { position: { x: 200, y: 180 }, ...extra });
    state.puddles.active = kind === null ? [] : [puddleAt(kind, 200)];
    const from = player.position.x;
    hold(1, { move: RIGHT });
    return player.position.x - from;
  };

  it('a un jugador que lo pisa, y no a uno que lo salta. La lava no frena', () => {
    expect(advanced('acid')).toBeCloseTo((165 / 60) * 0.6, 6);
    expect(advanced('lava')).toBeCloseTo(165 / 60, 6);
    const inTheAir = { height: 20, motion: { type: 'airborne', ticks: 5, from: 0 } };
    expect(advanced('acid', inTheAir)).toBeCloseTo(
      advanced(null, {
        ...inTheAir,
        motion: { ...inTheAir.motion },
      }),
      6,
    );
  });

  it('a los enemigos', () => {
    const walked = (puddles: PuddleState[]) => {
      const { state, rat, step } = game();
      state.puddles.active = puddles;
      step(1);
      return Math.hypot(rat.position.x - 200, rat.position.y - 180);
    };
    expect(walked([puddleAt('acid', 200)])).toBeCloseTo(walked([]) * 0.6, 6);
  });
});

it('el más grande se cruza de un salto, por el lado más largo', () => {
  const { state, player, hold } = game();
  state.enemies.alive = [];
  player.position = { x: 200 - 30, y: 180 };
  state.puddles.active = [puddleAt('lava', 200)];
  hold(1, { move: RIGHT, jump: true });
  hold(40, { move: RIGHT });
  expect(player.position.x).toBeGreaterThan(200 + 29);
  expect(player.health).toBe(100);
});

describe('la lava y los barriles rojos', () => {
  const barrel = (x: number, extra: Partial<RoomPiece> = { explosive: true }): RoomPiece => ({
    ...{ sprite: 'barril', x, y: 188, ...extra },
    footprint: { x: x - 8, y: 172, width: 16, height: 16 },
  });
  const lightsAt = (kind: string, piece: RoomPiece) => {
    const { state, hold } = game({ room: { covers: [piece] } });
    state.enemies.alive = [];
    state.puddles.active = [puddleAt(kind, 200)];
    return hold(20).filter((event) => event.type === 'coverLit' || event.type === 'explosion');
  };

  it('enciende al que toca, y explota', () => {
    expect(lightsAt('lava', barrel(230)).map(({ type }) => type)).toEqual([
      'coverLit',
      'explosion',
    ]);
  });

  it('no al que no llega, ni a una caja. El ácido, a ninguno', () => {
    expect(lightsAt('lava', barrel(240))).toEqual([]);
    expect(lightsAt('lava', barrel(230, {}))).toEqual([]);
    expect(lightsAt('acid', barrel(230))).toEqual([]);
  });
});

it('cuando la sala vuelve a empezar, el piso está limpio', () => {
  const { state, player, hold } = game();
  state.enemies.alive = [];
  player.health = 0;
  state.puddles.active = [puddleAt('acid', 200)];
  hold(91);
  expect(state.puddles.active).toEqual([]);
});
