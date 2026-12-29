import { describe, expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import type { Rect } from '../collision/collision';
import type { RoomPiece } from '../content/room-schema';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import { MAX_BULLETS } from './shooting';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { arm, ratAt, RIGHT, shooter, STILL } from './test-shooter';

const UP = { x: 0, y: -1 };
const { fan } = testContent.chain;

const pieceAt = (footprint: Rect): RoomPiece => ({
  sprite: 'pieza',
  x: footprint.x,
  y: footprint.y + footprint.height,
  footprint,
});
const inFront = pieceAt({ x: 200, y: 100, width: 30, height: 160 });

const degreesOf = ({ x, y }: Vector) => (Math.atan2(y, x) * 180) / Math.PI;

describe('el arma dispara su cadena', () => {
  it('al sumarse, cada uno trae lo que dicen los datos, con las armas cargadas', () => {
    const state = createSimulation(1);
    stepSimulation(state, [{ type: 'join', playerId: 0 }], testContent);
    expect(state.players[0]).toMatchObject({
      slots: [null, null, null],
      weapons: { pistol: { pieces: ['nail'], shots: 60 }, smg: null, cannon: null },
      active: 'pistol',
    });
  });

  it('sin ningún proyectil sale el clavo débil', () => {
    const { state, fire } = shooter({ weapon: [] });
    fire();
    expect(state.bullets).toMatchObject([{ damage: 5 }]);
  });

  it('las piezas fijas valen para el arma: Double en un slot saca dos', () => {
    const { state, fire } = shooter({ slots: ['double', null, null] });
    fire();
    expect(state.bullets).toHaveLength(2);
  });

  it('al volver a empezar la sala, cada uno tiene lo del principio', () => {
    const { player, state, step, fire } = shooter({ slots: ['double', 'bounce', null] });
    fire();
    player.health = 0;
    step(100);
    expect(state.players[0]?.health).toBe(100);
    expect(state.players[0]?.slots).toEqual([null, null, null]);
    expect(state.players[0]?.weapons.pistol?.shots).toBe(60);
  });
});

describe('el abanico', () => {
  it('Double abre los dos tiros, uno a cada lado de donde se apunta', () => {
    const { state, fire } = shooter({ slots: ['double', null, null] });
    fire();
    const [one = 0, other = 0] = state.bullets.map(({ velocity }) => degreesOf(velocity));
    expect(one).toBeCloseTo(-fan / 2, 1);
    expect(other).toBeCloseTo(fan / 2, 1);
  });

  it('con más tiros se abre lo mismo, y los reparte parejo', () => {
    const { state, fire } = shooter({ slots: ['double', 'double', null] });
    fire();
    const angles = state.bullets.map(({ velocity }) => degreesOf(velocity));
    [-fan / 2, -fan / 6, fan / 6, fan / 2].forEach((angle, index) => {
      expect(angles[index]).toBeCloseTo(angle, 1);
    });
  });

  it('dos proyectiles distintos de la cadena tampoco salen encimados', () => {
    const { state, fire } = shooter({ weapon: ['nail', 'nail'] });
    fire();
    expect(state.bullets).toHaveLength(2);
    expect(state.bullets[0]?.velocity.y).toBeLessThan(0);
    expect(state.bullets[1]?.velocity.y).toBeGreaterThan(0);
  });

  it('con el tope de tiros lleno, cada copia saca a uno de los más viejos', () => {
    const { state, fire } = shooter({ slots: ['double', null, null] });
    const old = { position: { x: 50, y: 50 }, height: 0, velocity: STILL };
    const reach = { overCovers: false, overPlatforms: false };
    state.bullets = Array.from({ length: MAX_BULLETS }, () => ({
      ...old,
      ...reach,
      ...{ damage: 1, radius: 3, knockback: 0, pierces: false, corrosion: null, hits: [] },
      ...{ hasHit: false, homingRange: 0, homingTurn: 0 },
      ...{ bounces: 0, shot: 0, step: 0, leaving: null },
    }));
    fire();
    expect(state.bullets).toHaveLength(MAX_BULLETS);
    expect(state.bullets.slice(-2).every(({ damage }) => damage === 10)).toBe(true);
  });
});

describe('Bounce', () => {
  const bouncing = { slots: ['bounce', null, null] };

  it('rebota en una pared y vuelve, a la misma velocidad', () => {
    const { state, step, fire } = shooter(bouncing, { walls: [inFront] });
    fire();
    // Sale de x = 124 y la pared está en 200: a 10 px por paso, choca en el octavo.
    step(8);
    expect(state.bullets).toMatchObject([{ velocity: { x: -600, y: 0 }, bounces: 2 }]);
    // No pierde el resto del paso: los 4 px que sobraban ya los hizo de vuelta.
    expect(state.bullets[0]?.position.x).toBeCloseTo(196, 6);
  });

  it('en diagonal solo cambia el lado que chocó', () => {
    const { state, step, fire } = shooter(bouncing, { walls: [inFront] });
    fire({ x: 0.8, y: 0.6 });
    step(12);
    expect(state.bullets[0]?.velocity.x).toBeCloseTo(-480, 6);
    expect(state.bullets[0]?.velocity.y).toBeCloseTo(360, 6);
  });

  it('también en los límites de la sala, y nunca sale de ella', () => {
    const { state, step, fire } = shooter(bouncing);
    fire({ x: -0.6, y: 0.8 });
    for (let tick = 0; tick < 200 && state.bullets.length > 0; tick++) {
      for (const { position } of state.bullets) {
        expect(position.x).toBeGreaterThanOrEqual(0);
        expect(position.y).toBeLessThanOrEqual(360);
      }
      step();
    }
    expect(state.bullets).toEqual([]);
  });

  it('da 3 rebotes, y al cuarto choque desaparece', () => {
    const behind = pieceAt({ x: 40, y: 100, width: 30, height: 160 });
    const { state, step, fire } = shooter(bouncing, { walls: [behind, inFront] });
    fire();
    let turns = 0;
    let direction = 1;
    for (let tick = 0; tick < 200 && state.bullets.length > 0; tick++) {
      step();
      const now = Math.sign(state.bullets[0]?.velocity.x ?? direction);
      if (now !== direction) turns++;
      direction = now;
    }
    expect(turns).toBe(3);
    expect(state.bullets).toEqual([]);
  });

  it('contra una cobertura rebota y la daña en cada golpe', () => {
    const behind = pieceAt({ x: 40, y: 100, width: 30, height: 160 });
    const { events, step, fire } = shooter(bouncing, { covers: [behind, inFront] });
    events.length = 0;
    fire();
    step(120);
    expect(events).toEqual([1, 0, 1, 0].map((cover) => ({ type: 'coverHit', cover })));
  });

  it('pegado a una pared rebota al salir del arma, y no queda del otro lado', () => {
    const { state, player, fire } = shooter(bouncing, { walls: [inFront] });
    player.position.x = 192;
    fire();
    expect(state.bullets).toMatchObject([{ position: { x: 184 }, velocity: { x: -600 } }]);
  });

  it('desde el piso rebota contra el borde de una plataforma', () => {
    const areas = [{ x: 200, y: 100, width: 30, height: 160 }];
    const platforms = { height: 24, cells: [], areas };
    const { state, step, fire } = shooter(bouncing, { platforms });
    fire();
    step(8);
    expect(state.bullets).toMatchObject([{ velocity: { x: -600, y: 0 }, bounces: 2 }]);
  });

  it('contra una Rat no rebota: le pega y se termina', () => {
    const { state, events, step, fire } = shooter(bouncing);
    const calm = {
      height: 0,
      facing: RIGHT,
      health: 20,
      push: STILL,
      corrosion: null,
      gun: null,
      hitBy: [],
    };
    state.enemies.alive = [
      { id: 0, kind: 'rat', position: { x: 200, y: 180 }, motion: { type: 'grounded' }, ...calm },
    ];
    events.length = 0;
    fire();
    step(10);
    expect(events).toEqual([{ type: 'enemyHit', enemy: 0 }]);
    expect(state.bullets).toEqual([]);
  });

  it('en una esquina exacta vuelve por donde vino', () => {
    const { state, player, step, fire } = shooter(bouncing);
    player.position = { x: 100, y: 100 };
    fire({ x: -Math.SQRT1_2, y: -Math.SQRT1_2 });
    step(15);
    expect(state.bullets[0]?.velocity.x).toBeGreaterThan(0);
    expect(state.bullets[0]?.velocity.y).toBeGreaterThan(0);
  });

  it('disparar para arriba también rebota', () => {
    const { state, step, fire } = shooter(bouncing);
    fire(UP);
    step(18);
    expect(state.bullets[0]?.velocity).toEqual({ x: 0, y: 600 });
  });
});

describe('On Hit y On Kill', () => {
  /** Dispara a una Rat a 100 px y frena apenas le pega. */
  function hitRat(build: Partial<Build>, health = 20) {
    const game = shooter(build);
    game.state.enemies.alive = [ratAt(0, 200, health)];
    game.events.length = 0;
    game.fire();
    for (let tick = 0; tick < 20 && game.events.length === 0; tick++) game.step();
    return game;
  }

  it('al pegar sale lo que sigue, desde donde pegó', () => {
    const { state, events } = hitRat({ weapon: ['nail', 'onHit', 'bounce'] });
    expect(events).toEqual([{ type: 'enemyHit', enemy: 0 }]);
    expect(state.bullets).toHaveLength(1);
    // Al borde de la Rat, que mide 20 de ancho y después del golpe dio un paso de 2 px. El clavo
    // ocupa 3 más.
    const rat = state.enemies.alive[0]?.position.x ?? 0;
    expect(state.bullets[0]?.position.x).toBeCloseTo(rat + 2 - 10 - 3, 6);
    // Bounce viene después de On Hit: es para el que sale.
    expect(state.bullets[0]?.bounces).toBe(3);
  });

  it('sale abierto unos 45° hacia un lado, que decide la semilla', () => {
    const angles = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
      const { state, step, fire } = shooter({ weapon: ['nail', 'onHit'] });
      state.random.value = seed;
      state.enemies.alive = [ratAt(0, 200)];
      fire();
      step(7);
      return Math.round(degreesOf(state.bullets[0]?.velocity ?? STILL));
    });
    expect(new Set(angles)).toEqual(new Set([-45, 45]));
  });

  it('no le vuelve a pegar a la Rat de la que sale, pero sí a otra', () => {
    const { state, events, step } = hitRat({ weapon: ['nail', 'onHit'] });
    const { position, velocity } = state.bullets[0] ?? { position: STILL, velocity: STILL };
    // En el camino del que salió.
    state.enemies.alive.push(ratAt(1, 200));
    const other = state.enemies.alive[1];
    if (other)
      other.position = { x: position.x + velocity.x / 10, y: position.y + velocity.y / 10 };
    step(10);
    expect(events).toEqual([
      { type: 'enemyHit', enemy: 0 },
      { type: 'enemyHit', enemy: 1 },
    ]);
  });

  it('después de salir de ella, un rebote sí le puede pegar', () => {
    const { state, step } = hitRat({ weapon: ['nail', 'onHit', 'nail'] });
    expect(state.bullets[0]?.leaving).toBe(0);
    step(6);
    expect(state.bullets[0]?.leaving).toBeNull();
  });

  it('On Hit no actúa contra una pared', () => {
    const { state, step, fire } = shooter({ weapon: ['nail', 'onHit'] }, { walls: [inFront] });
    fire();
    step(20);
    expect(state.bullets).toEqual([]);
  });

  it('On Kill actúa solo si mata', () => {
    expect(hitRat({ weapon: ['nail', 'onKill'] }, 20).state.bullets).toEqual([]);
    const { state, events } = hitRat({ weapon: ['nail', 'onKill'] }, 10);
    expect(events).toMatchObject([{ type: 'enemyKilled', enemy: 0 }]);
    expect(state.bullets).toHaveLength(1);
  });

  it('con los dos, el golpe que mata suelta lo que sigue dos veces', () => {
    const weapon = ['nail', 'onHit', 'onKill'];
    expect(hitRat({ weapon }, 20).state.bullets).toHaveLength(1);
    expect(hitRat({ weapon }, 10).state.bullets).toHaveLength(2);
  });

  it('también con la Rat pegada al arma', () => {
    const { state, events, fire } = shooter({ weapon: ['nail', 'onHit'] });
    state.enemies.alive = [ratAt(0, 116)];
    events.length = 0;
    fire();
    expect(events).toContainEqual({ type: 'enemyHit', enemy: 0 });
    expect(state.bullets).toHaveLength(1);
  });

  it('lo que sale vuela a la misma altura y por encima de lo mismo que el primero', () => {
    const { state, player, step, fire } = shooter({ weapon: ['nail', 'onHit'] });
    player.height = 24;
    player.motion = { type: 'airborne', ticks: 5, from: 24 };
    state.enemies.alive = [{ ...ratAt(0, 200), height: 24 }];
    fire();
    const [first] = state.bullets;
    step(7);
    const { height, overCovers, overPlatforms } = first ?? {};
    expect(state.bullets).toMatchObject([{ height, overCovers, overPlatforms, leaving: 0 }]);
    expect(overCovers).toBe(true);
  });

  it('el tope de 64 es de todo el disparo, con lo que sale al pegar', () => {
    const doubles = ['double', 'double', 'double', 'double', 'double'];
    const weapon = [...doubles, 'nail', 'onHit', ...doubles, 'nail'];
    const { state, step, fire } = shooter({ weapon });
    state.enemies.alive = [ratAt(0, 170, 10_000)];
    const seen = new Set<object>();
    fire();
    state.bullets.forEach((bullet) => seen.add(bullet));
    expect(seen.size).toBe(32);
    for (let tick = 0; tick < 90; tick++) {
      step();
      state.bullets.forEach((bullet) => seen.add(bullet));
    }
    expect(seen.size).toBe(64);
  });

  it('cambiar la build no cambia lo que ya salió', () => {
    const { state, player, step, fire } = shooter({ weapon: ['nail', 'onHit'] });
    state.enemies.alive = [ratAt(0, 200)];
    fire();
    arm(player, { weapon: ['nail'] });
    step(7);
    expect(state.bullets).toHaveLength(1);
  });

  it('un disparo se olvida cuando no le queda ningún tiro', () => {
    const { state, step } = hitRat({ weapon: ['nail', 'onHit'] });
    expect(state.shots.active).toHaveLength(1);
    step(90);
    expect(state.shots.active).toEqual([]);
  });
});
