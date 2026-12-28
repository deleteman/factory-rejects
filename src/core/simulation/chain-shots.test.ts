import { describe, expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import type { Rect } from '../collision/collision';
import type { Room, RoomPiece } from '../content/room-schema';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import type { SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { MAX_BULLETS } from './shooting';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';

const STILL = { x: 0, y: 0 };
const RIGHT = { x: 1, y: 0 };
const UP = { x: 0, y: -1 };
const { fan } = testContent.chain;

const pieceAt = (footprint: Rect): RoomPiece => ({
  sprite: 'pieza',
  x: footprint.x,
  y: footprint.y + footprint.height,
  footprint,
});
const inFront = pieceAt({ x: 200, y: 100, width: 30, height: 160 });

/** Un jugador en (100, 180) con esas piezas, en una sala de 640 × 360. */
function shooter(build: Partial<Build>, room: Partial<Room> = {}) {
  const content = { ...testContent, room: { ...testContent.room, ...room } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  player.build = { slots: [null, null, null], weapon: ['nail'], ...build };
  const events: SimulationEvent[] = [];
  const step = (ticks = 1, controls: { aim?: Vector; shoot?: boolean } = {}) => {
    const command: SimulationCommand = {
      ...{ type: 'control', playerId: 0, move: STILL, jump: false },
      ...{ aim: STILL, shoot: false, ...controls },
    };
    for (let tick = 0; tick < ticks; tick++) {
      events.push(...stepSimulation(state, [command], content));
    }
  };
  const fire = (aim: Vector = RIGHT) => {
    step(1, { aim, shoot: true });
  };
  return { state, player, events, step, fire };
}

const degreesOf = ({ x, y }: Vector) => (Math.atan2(y, x) * 180) / Math.PI;

describe('el arma dispara su cadena', () => {
  it('al sumarse, cada uno trae la build de los datos', () => {
    const state = createSimulation(1);
    stepSimulation(state, [{ type: 'join', playerId: 0 }], testContent);
    expect(state.players[0]?.build).toEqual(testContent.players.startingBuild);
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

  it('la build se conserva cuando la sala vuelve a empezar', () => {
    const { player, state, step } = shooter({ slots: ['double', 'bounce', null] });
    player.health = 0;
    step(100);
    expect(state.players[0]?.health).toBe(100);
    expect(state.players[0]?.build.slots).toEqual(['double', 'bounce', null]);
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
      damage: 1,
      bounces: 0,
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
    const calm = { height: 0, facing: RIGHT, health: 20, push: STILL };
    state.rats.alive = [
      { id: 0, position: { x: 200, y: 180 }, motion: { type: 'grounded' }, ...calm },
    ];
    events.length = 0;
    fire();
    step(10);
    expect(events).toEqual([{ type: 'ratHit', rat: 0 }]);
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
