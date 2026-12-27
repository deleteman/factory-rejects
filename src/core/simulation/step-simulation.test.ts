import { describe, expect, it } from 'vitest';
import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import type { PlayerId, SimulationCommand } from './commands';
import { createSimulation, type PlayerState, type SimulationState } from './simulation-state';
import { stepSimulation } from './step-simulation';

const content: GameContent = {
  players: { runSpeed: 165, bodyRadius: 8 },
  testRoom: { width: 640, height: 360 },
};

function simulationWith(...playerIds: PlayerId[]): SimulationState {
  const state = createSimulation(1);
  const joins = playerIds.map((playerId) => ({ type: 'join', playerId }) as const);
  stepSimulation(state, joins, content);
  return state;
}

function control(playerId: PlayerId, move: Vector, aim: Vector = { x: 0, y: 0 }) {
  return { type: 'control', playerId, move, aim } satisfies SimulationCommand;
}

function playerOf(state: SimulationState, id: PlayerId): PlayerState {
  const player = state.players.find((candidate) => candidate.id === id);
  if (!player) throw new Error(`No está el jugador ${id}`);
  return player;
}

/** Distancia que recorre un jugador si mantiene el stick así durante un segundo. */
function distanceInOneSecond(move: Vector): number {
  const state = simulationWith(0);
  const start = { ...playerOf(state, 0).position };
  for (let tick = 0; tick < 60; tick++) stepSimulation(state, [control(0, move)], content);
  const end = playerOf(state, 0).position;
  return Math.sqrt((end.x - start.x) ** 2 + (end.y - start.y) ** 2);
}

describe('sumarse', () => {
  it('la partida empieza sin jugadores', () => {
    expect(createSimulation(1).players).toEqual([]);
  });

  it('sumarse agrega al jugador y lo anuncia', () => {
    const state = createSimulation(1);
    const events = stepSimulation(state, [{ type: 'join', playerId: 1 }], content);
    expect(events).toEqual([{ type: 'playerJoined', playerId: 1 }]);
    expect(state.players.map((player) => player.id)).toEqual([1]);
  });

  it('sumarse dos veces no duplica al jugador ni lo vuelve a anunciar', () => {
    const state = simulationWith(0);
    expect(stepSimulation(state, [{ type: 'join', playerId: 0 }], content)).toEqual([]);
    expect(state.players).toHaveLength(1);
  });

  it('entran cuatro jugadores, cada uno en su lugar', () => {
    const state = simulationWith(0, 1, 2, 3);
    const places = state.players.map(({ position }) => `${position.x},${position.y}`);
    expect(new Set(places).size).toBe(4);
  });
});

describe('correr', () => {
  it.each([
    ['derecha', { x: 1, y: 0 }],
    ['abajo', { x: 0, y: 1 }],
    ['en diagonal', { x: 1, y: 1 }],
  ])('%s, recorre 165 píxeles en un segundo', (_name, move) => {
    expect(distanceInOneSecond(move)).toBeCloseTo(165, 6);
  });

  it('con el stick a la mitad, va a la mitad de la velocidad', () => {
    expect(distanceInOneSecond({ x: 0.5, y: 0 })).toBeCloseTo(82.5, 6);
  });

  it('sin acciones, el jugador se queda quieto', () => {
    const state = simulationWith(0);
    const before = { ...playerOf(state, 0).position };
    stepSimulation(state, [], content);
    expect(playerOf(state, 0).position).toEqual(before);
  });

  it('cada jugador se mueve solo con sus acciones', () => {
    const state = simulationWith(0, 1);
    const before = { ...playerOf(state, 1).position };
    stepSimulation(state, [control(0, { x: 1, y: 0 })], content);
    expect(playerOf(state, 1).position).toEqual(before);
  });

  it('las acciones de alguien que no se sumó no hacen nada', () => {
    const state = simulationWith(0);
    expect(stepSimulation(state, [control(3, { x: 1, y: 0 })], content)).toEqual([]);
    expect(state.players).toHaveLength(1);
  });

  it.each([
    ['arriba a la izquierda', { x: -1, y: -1 }, { x: 8, y: 8 }],
    ['abajo a la derecha', { x: 1, y: 1 }, { x: 632, y: 352 }],
  ])('%s, el cuerpo entero queda dentro de la sala', (_name, move, corner) => {
    const state = simulationWith(0);
    for (let tick = 0; tick < 600; tick++) stepSimulation(state, [control(0, move)], content);
    expect(playerOf(state, 0).position).toEqual(corner);
  });
});

describe('mirar', () => {
  const right = { x: 1, y: 0 };
  const up = { x: 0, y: -1 };
  const still = { x: 0, y: 0 };

  it('mira a donde apunta, aunque camine para otro lado', () => {
    const state = simulationWith(0);
    stepSimulation(state, [control(0, right, up)], content);
    expect(playerOf(state, 0).facing).toEqual(up);
  });

  it('si no apunta, mira a donde camina', () => {
    const state = simulationWith(0);
    stepSimulation(state, [control(0, right)], content);
    expect(playerOf(state, 0).facing).toEqual(right);
  });

  it('si no apunta ni camina, sigue mirando a donde miraba', () => {
    const state = simulationWith(0);
    stepSimulation(state, [control(0, still, up)], content);
    stepSimulation(state, [control(0, still)], content);
    expect(playerOf(state, 0).facing).toEqual(up);
  });
});

describe('determinismo', () => {
  it('cuenta los pasos', () => {
    const state = createSimulation(1);
    stepSimulation(state, [], content);
    stepSimulation(state, [], content);
    expect(state.tick).toBe(2);
  });

  it('una copia del estado sigue igual que el original', () => {
    const original = simulationWith(0, 1);
    const copy = JSON.parse(JSON.stringify(original)) as SimulationState;
    for (let tick = 0; tick < 100; tick++) {
      const commands = [control(0, { x: 0.3, y: -0.7 }), control(1, { x: -1, y: 0.2 })];
      stepSimulation(original, commands, content);
      stepSimulation(copy, commands, content);
    }
    expect(copy).toEqual(original);
  });
});
