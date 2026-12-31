import { describe, expect, it } from 'vitest';
import { testContent } from '../core/content/test-content';
import type { Vector } from '../core/math/vector';
import { createSimulation, type SimulationState } from '../core/simulation/simulation-state';
import { stepSimulation } from '../core/simulation/step-simulation';
import { createBot, playStep } from './bot';

const REACTION = 12;

/** Dos jugadores; el segundo está caído, con su marca ahí. */
function withDownedBot(mark: Vector): SimulationState {
  const state = createSimulation(1);
  const joins = [0, 1].map((playerId) => ({ type: 'join', playerId }) as const);
  stepSimulation(state, joins as Parameters<typeof stepSimulation>[1], testContent);
  const player = state.players[1];
  if (!player) throw new Error('falta el segundo jugador');
  Object.assign(player, { health: 0, comeback: { left: 300, mark, arriving: null } });
  return state;
}

function addRats(state: SimulationState, positions: readonly Vector[]): void {
  for (const position of positions) {
    state.enemies.alive.push({
      ...{ id: state.enemies.nextId++, kind: 'rat', position, height: 0 },
      ...{ motion: { type: 'grounded' }, facing: { x: 0, y: 1 }, health: 10 },
      ...{ push: { x: 0, y: 0 }, corrosion: null, gun: null, hitBy: [] },
    });
  }
}

/** Lo que decide cuando le toca mirar. */
function decideMove(state: SimulationState): Vector {
  const bot = createBot(1, 1);
  for (let step = 0; step < REACTION; step++) {
    playStep(bot, state, testContent);
    state.tick++;
  }
  return playStep(bot, state, testContent).move;
}

describe('el bot caído', () => {
  it('lleva su marca adonde el golpe les pega a más enemigos', () => {
    const state = withDownedBot({ x: 300, y: 200 });
    addRats(state, [
      { x: 260, y: 200 },
      { x: 400, y: 200 },
      { x: 410, y: 200 },
    ]);
    const { x, y } = decideMove(state);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0);
  });

  it('la deja quieta cuando ya llegó', () => {
    const state = withDownedBot({ x: 300, y: 200 });
    addRats(state, [{ x: 304, y: 200 }]);
    expect(decideMove(state)).toEqual({ x: 0, y: 0 });
  });

  it('sin enemigos, la lleva con un compañero en pie', () => {
    const state = withDownedBot({ x: 300, y: 200 });
    Object.assign(state.players[0] ?? {}, { position: { x: 300, y: 300 } });
    expect(decideMove(state).y).toBeCloseTo(1);
  });

  it('no hace nada más que moverla', () => {
    const state = withDownedBot({ x: 300, y: 200 });
    addRats(state, [{ x: 400, y: 200 }]);
    const bot = createBot(1, 1);
    for (let step = 0; step < 2 * REACTION; step++) {
      const command = playStep(bot, state, testContent);
      expect(command).toMatchObject({ shoot: false, jump: false, throw: false, mark: false });
      state.tick++;
    }
  });
});
