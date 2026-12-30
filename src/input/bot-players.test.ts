import { describe, expect, it } from 'vitest';
import { testContent } from '../core/content/test-content';
import { createSimulation } from '../core/simulation/simulation-state';
import { stepSimulation } from '../core/simulation/step-simulation';
import { BotPlayers } from './bot-players';

function play(bots: BotPlayers, state = createSimulation(1)) {
  stepSimulation(state, bots.readCommands(state, testContent), testContent);
  return state;
}

describe('los compañeros bots', () => {
  it('dejan el primer lugar para una persona, y entran hasta tres', () => {
    const bots = new BotPlayers();
    const state = createSimulation(1);
    expect([1, 2, 3, 4].map(() => bots.add(state))).toEqual([1, 2, 3, null]);
  });

  it('no toman el lugar de alguien que ya juega', () => {
    const state = createSimulation(1);
    stepSimulation(state, [{ type: 'join', playerId: 1 }], testContent);
    expect(new BotPlayers().add(state)).toBe(2);
  });

  it('se saca al último que entró, y su lugar queda para el final', () => {
    const bots = new BotPlayers();
    const state = createSimulation(1);
    bots.add(state);
    bots.add(state);
    play(bots, state);
    expect(bots.remove()).toBe(2);
    play(bots, state);
    expect(state.players.map(({ id }) => id)).toEqual([1]);
    expect(bots.add(state)).toBe(3);
    expect([bots.remove(), bots.remove(), bots.remove()]).toEqual([3, 1, null]);
  });

  it('se suman solos en el paso siguiente, y después pelean', () => {
    const bots = new BotPlayers();
    const state = createSimulation(1);
    bots.add(state);
    play(bots, state);
    expect(state.players.map(({ id }) => id)).toEqual([1]);
    expect(bots.readCommands(state, testContent)).toMatchObject([{ type: 'control', playerId: 1 }]);
  });
});
