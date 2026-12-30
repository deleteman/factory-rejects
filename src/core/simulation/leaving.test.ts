import { describe, expect, it } from 'vitest';
import { testContent } from '../content/test-content';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { ratAt } from './test-shooter';

/** 1 segundo. */
const ARRIVAL = 60;

function play(...ids: PlayerId[]) {
  const state = createSimulation(1);
  const step = (commands: SimulationCommand[] = [], ticks = 1): SimulationEvent[] => {
    const first = stepSimulation(state, commands, testContent);
    const rest = Array.from({ length: ticks - 1 }, () => stepSimulation(state, [], testContent));
    return [...first, ...rest.flat()];
  };
  const join = (playerId: PlayerId) => step([{ type: 'join', playerId }]);
  const leave = (playerId: PlayerId) => step([{ type: 'leave', playerId }]);
  step(ids.map((playerId) => ({ type: 'join', playerId })));
  const find = (id: PlayerId) => {
    const player = state.players.find((candidate) => candidate.id === id);
    if (!player) throw new Error(`Falta J${id + 1}`);
    return player;
  };
  for (const player of state.players) player.safeTicks = 1e6;
  return { state, step, join, leave, find };
}

describe('irse', () => {
  it('sale de la sala, y los demás siguen', () => {
    const { state, find, leave } = play(0, 1);
    const { position } = find(1);
    expect(leave(1)).toEqual([{ type: 'playerLeft', playerId: 1, position, height: 0 }]);
    expect(state.players.map(({ id }) => id)).toEqual([0]);
  });

  it('el que no está no se puede ir', () => {
    expect(play(0).leave(2)).toEqual([]);
  });

  it('si vuelve, cae del cielo con la vida, las piezas y las armas que tenía', () => {
    const { step, join, leave, find } = play(0, 1);
    const pistol = { pieces: ['saw'], shots: 7, cooldown: 0, marked: 0 };
    Object.assign(find(1), { health: 30, slots: ['double', null, null] });
    find(1).weapons.pistol = { ...pistol };
    leave(1);
    step([], 300);
    join(1);
    expect(find(1).health).toBe(0);
    step([], ARRIVAL);
    expect(find(1)).toMatchObject({ health: 30, slots: ['double', null, null], comeback: null });
    expect(find(1).weapons.pistol).toEqual(pistol);
  });

  it('irse y volver mientras todavía llega no cambia su vida', () => {
    const { step, join, leave, find } = play(0, 1);
    find(1).health = 30;
    leave(1);
    join(1);
    step([], 10);
    leave(1);
    join(1);
    step([], ARRIVAL);
    expect(find(1).health).toBe(30);
  });

  it('irse caído no saltea la espera', () => {
    const { step, join, leave, find } = play(0, 1);
    find(1).health = 0;
    step([], 61);
    const left = find(1).comeback?.left ?? 0;
    leave(1);
    step([], 600);
    join(1);
    expect(find(1)).toMatchObject({ health: 0, falls: 1 });
    // El paso en que vuelve ya cuenta.
    expect(find(1).comeback?.left).toBe(left - 1);
  });

  it('la Streak no se guarda', () => {
    const { join, leave, find } = play(0, 1);
    find(1).streak = { kills: 9, left: 60 };
    leave(1);
    join(1);
    expect(find(1).streak).toEqual({ kills: 0, left: 0 });
  });

  it('una pieza en camino le llega aunque ya se haya ido', () => {
    const { state, step, join, leave, find } = play(0, 1);
    state.keptPieces = [{ playerId: 1, piece: 'saw', from: { x: 0, y: 0 }, height: 0, ticks: 0 }];
    leave(1);
    expect(step([], 60).filter(({ type }) => type === 'pieceEaten')).toEqual([]);
    join(1);
    expect(find(1).slots).toEqual(['saw', null, null]);
  });
});

describe('cuándo termina', () => {
  it('si se van todos, la sala vuelve a empezar, y nadie guarda nada', () => {
    const { state, join, leave, find } = play(0, 1);
    state.enemies.alive = [ratAt(1, 600)];
    find(0).health = 30;
    leave(0);
    expect(leave(1)).toContainEqual({ type: 'roomRestarted' });
    expect(state).toMatchObject({ players: [], away: [], enemies: { alive: [], wave: 0 } });
    join(0);
    expect(find(0)).toMatchObject({ health: 100, comeback: null });
  });

  it('si se va el único que quedaba en pie, la sala vuelve a empezar para los demás', () => {
    const { state, step, leave, find } = play(0, 1);
    find(1).health = 0;
    leave(0);
    expect(step([], 90)).toContainEqual({ type: 'roomRestarted' });
    expect(state).toMatchObject({ players: [{ id: 1, health: 100 }], away: [] });
  });

  it('el que entra justo cuando se va el último empieza de cero, sin esperar', () => {
    const { step, find } = play(0);
    step([
      { type: 'leave', playerId: 0 },
      { type: 'join', playerId: 1 },
    ]);
    expect(find(1)).toMatchObject({ health: 100, comeback: null });
  });
});
