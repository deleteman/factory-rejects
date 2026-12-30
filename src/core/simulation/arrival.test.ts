import { describe, expect, it } from 'vitest';
import type { Room } from '../content/room-schema';
import { testContent } from '../content/test-content';
import { vectorLength, type Vector } from '../math/vector';
import type { PlayerId } from './commands';
import type { SimulationEvent } from './events';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { ratAt } from './test-shooter';

/** 1 segundo. */
const ARRIVAL = 60;
const between = (one: Vector, other: Vector) =>
  vectorLength({ x: one.x - other.x, y: one.y - other.y });

/** J1 ya pelea en ese lugar, sin que nada lo lastime. */
function fight(position: Vector, room: Partial<Room> = {}) {
  const content = { ...testContent, room: { ...testContent.room, ...room } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const find = (id: PlayerId) => {
    const player = state.players.find((candidate) => candidate.id === id);
    if (!player) throw new Error(`Falta J${id + 1}`);
    return player;
  };
  Object.assign(find(0), { position: { ...position }, safeTicks: 1e6 });
  const join = (...ids: PlayerId[]): SimulationEvent[] =>
    stepSimulation(
      state,
      ids.map((playerId) => ({ type: 'join', playerId })),
      content,
    );
  const step = (ticks = 1): SimulationEvent[] =>
    Array.from({ length: ticks }, () => stepSimulation(state, [], content)).flat();
  return { state, find, join, step };
}

describe('sumarse en plena pelea', () => {
  it('cae del cielo al segundo, junto al grupo, con toda la vida', () => {
    const { find, join, step } = fight({ x: 300, y: 180 });
    expect(join(1)).toEqual([{ type: 'playerJoined', playerId: 1 }]);
    expect(find(1).health).toBe(0);
    // El paso en que se suma ya cuenta.
    expect(step(ARRIVAL - 2)).toEqual([]);
    const { position } = find(1);
    expect(step()).toEqual([{ type: 'playerArrived', playerId: 1, position, height: 0 }]);
    expect(find(1)).toMatchObject({ health: 100, comeback: null, falls: 0, guardTicks: 90 });
    expect(between(find(1).position, find(0).position)).toBeLessThanOrEqual(50);
  });

  it('empieza con las armas del principio', () => {
    const { find, join, step } = fight({ x: 300, y: 180 });
    join(1);
    step(ARRIVAL);
    expect(find(1).weapons).toEqual(find(0).weapons);
  });

  it('no les pega a los enemigos al caer', () => {
    const { state, join, step } = fight({ x: 300, y: 180 });
    state.enemies.alive = [ratAt(1, 320)];
    join(1);
    step(ARRIVAL);
    expect(state.enemies.alive).toMatchObject([{ health: 20 }]);
  });

  it('cae del lado donde no hay enemigos', () => {
    const { state, find, join } = fight({ x: 300, y: 180 });
    state.enemies.alive = [ratAt(1, 380)];
    join(1);
    expect(find(1).comeback?.mark.x).toBe(300 - 48);
  });

  it('dos que entran a la vez no caen en el mismo lugar', () => {
    const { find, join } = fight({ x: 300, y: 180 });
    join(1, 2);
    const [one, other] = [find(1).comeback?.mark, find(2).comeback?.mark];
    if (!one || !other) throw new Error('Falta una marca');
    expect(between(one, other)).toBeGreaterThanOrEqual(16);
  });

  it('nunca cae sobre una pared, ni afuera de la sala', () => {
    const footprint = { x: 60, y: 0, width: 60, height: 360 };
    const walls = [{ sprite: 'pared', x: 90, y: 360, footprint }];
    const { find, join, step } = fight({ x: 30, y: 60 }, { walls });
    join(1);
    step(ARRIVAL);
    const { x, y } = find(1).position;
    expect(x).toBeGreaterThanOrEqual(8);
    expect(x).toBeLessThanOrEqual(52);
    expect(y).toBeGreaterThanOrEqual(8);
  });

  it('cae a la vista, aunque la sala sea más grande que la pantalla', () => {
    const { find, join } = fight({ x: 1500, y: 500 }, { width: 2000, height: 1000 });
    join(1);
    expect(find(1).comeback?.mark).toMatchObject({ x: 1548, y: 500 });
  });

  it('no salva la partida: si caen todos antes de que llegue, la sala vuelve a empezar', () => {
    const { state, find, join, step } = fight({ x: 300, y: 180 });
    find(0).health = 0;
    step();
    join(1);
    expect(step(90)).toContainEqual({ type: 'roomRestarted' });
    expect(state.players.map(({ health }) => health)).toEqual([100, 100]);
  });
});
