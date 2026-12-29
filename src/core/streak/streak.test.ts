import { describe, expect, it } from 'vitest';
import type { RoomPiece } from '../content/room-schema';
import type { GameContent } from '../content/schemas';
import { testContent } from '../content/test-content';
import type { PlayerId } from '../simulation/commands';
import { damageEnemy } from '../simulation/enemies/enemy-damage';
import type { SimulationEvent } from '../simulation/events';
import { createPlayer } from '../simulation/health';
import { createSimulation, type EnemyState } from '../simulation/simulation-state';
import { stepSimulation } from '../simulation/step-simulation';
import { ratAt, shooter } from '../simulation/test-shooter';
import { levelOf } from './streak';

const { rat } = testContent.enemies.kinds;
if (!rat) throw new Error('Falta la Rat');
// Se queda quieta y no lastima: acá solo importa la cuenta.
const { health, bodyRadius, body, blastPush, puddle, weaponDrop, healthDrop, hop } = rat;
const still = {
  health,
  bodyRadius,
  body,
  blastPush,
  puddle,
  weaponDrop,
  healthDrop,
  hop,
  runSpeed: 1e-9,
};

/** Jugadores lejos de una Rat que no molesta, para que el tiempo corra. */
function game({
  players = 1,
  room = {},
}: { players?: number; room?: Partial<GameContent['room']> } = {}) {
  const content: GameContent = {
    ...testContent,
    room: { ...testContent.room, ...room },
    enemies: {
      ...testContent.enemies,
      kinds: { rat: still, brick: { ...still, health: 160, refillsStreak: true } },
    },
  };
  const state = createSimulation(1);
  state.players = Array.from({ length: players }, (_, id) => createPlayer(id as PlayerId, content));
  const bystander = ratAt(1000, 620, 1e9);
  bystander.position.y = 340;
  state.enemies.alive = [bystander];
  const events: SimulationEvent[] = [];
  let nextId = 0;
  const add = (kind = 'rat', health = 20): EnemyState => {
    const enemy = { ...ratAt(nextId++, 600, health), kind };
    enemy.position.y = 20;
    state.enemies.alive.push(enemy);
    return enemy;
  };
  const hit = (enemy: EnemyState, playerId: PlayerId | null, damage = 1) => {
    const by = playerId === null ? null : { playerId, critChance: 0, ignoresShields: true };
    const blow = { damage, push: null, by, from: null, puddle: null };
    const happened = damageEnemy(state, enemy, blow, content).events;
    return happened;
  };
  /** Avanza. Lo que se le pasa cuenta como que pasó en el primer paso. */
  const step = (ticks = 1) => {
    for (let tick = 0; tick < ticks; tick++) events.push(...stepSimulation(state, [], content));
  };
  const streak = (id = 0) => state.players[id]?.streak;
  return { state, content, events, bystander, add, hit, step, streak };
}

/** Con un tiro de verdad: el golpe y la cuenta salen del mismo paso. */
function kill(match: ReturnType<typeof game>, count: number, playerId: PlayerId = 0) {
  const { state, add } = match;
  for (let index = 0; index < count; index++) {
    const enemy = add();
    enemy.corrosion = {
      ...{ damage: 99, bitesLeft: 1, nextBite: 1 },
      source: {
        ...{ shot: 500 + playerId, step: 0, height: 0, overCovers: false, overPlatforms: false },
        facing: { x: 1, y: 0 },
      },
    };
  }
  state.shots.active.push({
    ...{ id: 500 + playerId, playerId, critChance: 0, ignoresShields: false, plan: [] },
    executionsLeft: 0,
  });
  match.step();
}

describe('los niveles', () => {
  it.each([
    [0, null],
    [1, 'x1'],
    [5, 'x1'],
    [6, 'x2'],
    [13, 'x2'],
    [14, 'x3'],
    [99, 'x3'],
  ])('con %d bajas seguidas: %s', (kills, level) => {
    expect(levelOf(kills, testContent)).toBe(level);
  });

  it('avisa al subir, una vez por nivel', () => {
    const match = game();
    kill(match, 1);
    kill(match, 1);
    kill(match, 4);
    expect(match.streak()).toEqual({ kills: 6, left: 120 });
    expect(match.events.filter(({ type }) => type === 'streakRaised')).toEqual([
      { type: 'streakRaised', playerId: 0, level: 'x1' },
      { type: 'streakRaised', playerId: 0, level: 'x2' },
    ]);
  });
});

describe('el tiempo para la próxima baja', () => {
  it.each([
    { kills: 1, ticks: 150, left: 0, lost: 'x1', level: null },
    { kills: 6, ticks: 120, left: 0, lost: 'x2', level: null },
    { kills: 14, ticks: 90, left: 6, lost: 'x3', level: 'x2' },
  ])('con $kills bajas se corta a los $ticks pasos, y quedan $left', (expected) => {
    const { kills, ticks, left, lost, level } = expected;
    const match = game();
    kill(match, kills);
    match.step(ticks - 1);
    expect(match.streak()?.kills).toBe(kills);
    match.step();
    expect(match.streak()?.kills).toBe(left);
    expect(match.events.at(-1)).toEqual({ type: 'streakCut', playerId: 0, lost, level });
  });

  it('de x3 baja a x2 con su tiempo entero, y después a cero', () => {
    const match = game();
    kill(match, 14);
    match.step(90);
    expect(match.streak()).toEqual({ kills: 6, left: 120 });
    match.step(120);
    expect(match.streak()).toEqual({ kills: 0, left: 0 });
  });

  it('otra baja lo vuelve a llenar, también en el último paso', () => {
    const match = game();
    kill(match, 1);
    match.step(149);
    kill(match, 1);
    expect(match.streak()).toEqual({ kills: 2, left: 150 });
  });

  it('se frena si no queda ningún enemigo en la sala', () => {
    const match = game();
    kill(match, 1);
    match.state.enemies.alive = [];
    match.step(600);
    expect(match.streak()).toEqual({ kills: 1, left: 150 });
    match.state.enemies.alive = [match.bystander];
    match.step(150);
    expect(match.streak()?.kills).toBe(0);
  });

  /** Le saca vida con ácido: es un golpe de verdad, en el paso. */
  const bite = (match: ReturnType<typeof game>, enemy: EnemyState) => {
    enemy.corrosion = {
      ...{ damage: 1, bitesLeft: 1, nextBite: 1 },
      source: {
        ...{ shot: 700, step: 0, height: 0, overCovers: false, overPlatforms: false },
        facing: { x: 1, y: 0 },
      },
    };
    match.state.shots.active.push({
      ...{ id: 700, playerId: 0, critChance: 0, ignoresShields: false, plan: [] },
      executionsLeft: 0,
    });
    match.step();
  };

  it('pegarle a un Brick lo llena, sin sumar bajas. A una Rat, no', () => {
    const match = game();
    kill(match, 1);
    match.step(100);
    bite(match, match.add('rat', 1000));
    expect(match.streak()).toEqual({ kills: 1, left: 49 });
    bite(match, match.add('brick', 1000));
    expect(match.streak()).toEqual({ kills: 1, left: 150 });
  });

  it('pegarle a un Brick no empieza ninguna', () => {
    const match = game();
    bite(match, match.add('brick', 1000));
    expect(match.streak()).toEqual({ kills: 0, left: 0 });
  });

  it('si el jugador cae, vuelve a cero', () => {
    const match = game({ players: 2 });
    kill(match, 14);
    const [player] = match.state.players;
    if (!player) throw new Error('No hay jugador');
    player.health = 0;
    match.step();
    expect(match.streak()).toEqual({ kills: 0, left: 0 });
    expect(match.events.at(-1)).toEqual({
      type: 'streakCut',
      playerId: 0,
      lost: 'x3',
      level: null,
    });
  });
});

describe('de quién es una baja', () => {
  const killersOf = (events: readonly SimulationEvent[]) =>
    events.flatMap((event) => (event.type === 'enemyKilled' ? [event.killers] : []));

  it('de quien lo remata, y de los que le pegaron en los últimos 2 segundos', () => {
    for (const [ticks, killers] of [
      [120, [0, 1]],
      [121, [1]],
    ] as const) {
      const { state, add, hit } = game({ players: 3 });
      const enemy = add();
      hit(enemy, 0);
      state.tick += ticks;
      expect(killersOf(hit(enemy, 1, 99))).toEqual([killers]);
    }
  });

  it('suma para los dos', () => {
    const match = game({ players: 2 });
    for (const player of [0, 1] as const) {
      const enemy = match.add();
      match.hit(enemy, player);
    }
    for (const enemy of match.state.enemies.alive.slice(1)) {
      enemy.health = 1;
    }
    const [, first, second] = match.state.enemies.alive;
    if (!first || !second) throw new Error('Faltan');
    // El 1 remata a los dos: uno solo lo había tocado el 0.
    const killed = [...match.hit(first, 1, 9), ...match.hit(second, 1, 9)];
    expect(killersOf(killed)).toEqual([[0, 1], [1]]);
  });

  it('un golpe que frena el escudo no cuenta', () => {
    const { content, state, add } = game();
    const brick = add('brick');
    const { brick: kind } = content.enemies.kinds;
    if (!kind) throw new Error('Falta el Brick');
    kind.shield = { arc: 120, turn: 90 };
    const by = { playerId: 0, critChance: 0, ignoresShields: false } as const;
    const blow = { damage: 5, push: null, by, from: brick.facing, puddle: null };
    expect(damageEnemy(state, brick, blow, content).blocked).toBe(true);
    expect(brick.hitBy).toEqual([]);
  });

  it('al caído no le suma', () => {
    const { state, add, hit } = game({ players: 2 });
    const enemy = add();
    hit(enemy, 0);
    const [fallen] = state.players;
    if (fallen) fallen.health = 0;
    expect(killersOf(hit(enemy, 1, 99))).toEqual([[1]]);
  });

  it('un pisotón es de quien lo dio', () => {
    const { state, player, step, events } = shooter({});
    state.enemies.alive = [ratAt(0, 100)];
    Object.assign(player, { height: 30, motion: { type: 'falling', ticks: 3, from: 40 } });
    step(12);
    expect(killersOf(events)).toEqual([[0]]);
    expect(player.streak.kills).toBe(1);
  });

  it('un charco es de quien lo dejó', () => {
    const { state, step, events } = shooter({});
    state.enemies.alive = [ratAt(0, 400, 1)];
    state.puddles.active = [
      ...[{ id: 9, kind: 'lava', size: 'large' as const, position: { x: 400, y: 180 }, height: 0 }],
    ].map((puddle) => ({ ...puddle, ticks: 0, by: 0 as const }));
    step(6);
    expect(killersOf(events)).toEqual([[0]]);
  });
});

describe('los barriles', () => {
  const barrelAt = (x: number): RoomPiece => ({
    ...{ sprite: 'barril', x, y: 190, explosive: true },
    footprint: { x: x - 10, y: 170, width: 20, height: 20 },
  });

  it('la baja es de quien lo encendió, también en cadena, y el daño lleva su nombre', () => {
    const { state, player, fire, step, events, content } = {
      ...shooter({}, { covers: [barrelAt(250), barrelAt(300)] }),
      content: testContent,
    };
    state.covers = [{ index: 0, health: 10, fuse: null, litBy: null }];
    // Solo la alcanza el segundo.
    state.enemies.alive = [ratAt(0, 390)];
    events.length = 0;
    fire();
    for (let tick = 0; tick < 60 && state.enemies.alive.length > 0; tick++) {
      for (const enemy of state.enemies.alive) enemy.position = { x: 355, y: 180 };
      step();
    }
    expect(content.covers.explosive.damage).toBeGreaterThan(20);
    expect(events).toContainEqual(expect.objectContaining({ type: 'enemyKilled', killers: [0] }));
    expect(player.streak.kills).toBe(1);
  });

  it('si lo encendió un enemigo, no es de nadie', () => {
    const { state, player, step, events } = shooter({}, { covers: [barrelAt(300)] });
    state.covers = [{ index: 0, health: 0, fuse: 1, litBy: null }];
    state.enemies.alive = [ratAt(0, 320)];
    step(2);
    expect(events).toContainEqual(expect.objectContaining({ type: 'enemyKilled', killers: [] }));
    expect(player.streak.kills).toBe(0);
  });
});
