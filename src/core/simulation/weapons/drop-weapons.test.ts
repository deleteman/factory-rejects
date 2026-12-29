import { describe, expect, it } from 'vitest';
import type { GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { PlayerId } from '../commands';
import type { SimulationEvent } from '../events';
import { createPlayer } from '../health';
import { createSimulation } from '../simulation-state';
import { dropWeapons } from './drop-weapons';

const INTERVAL = 15 * 60;
const COUNT = 4000;

const killed = (killers: PlayerId[] = [0], kind = 'rat'): SimulationEvent => ({
  ...{ type: 'enemyKilled', enemy: 0, kind, position: { x: 300, y: 100 }, height: 0 },
  ...{ cause: 'shot', killers },
});

/** Un jugador por cada número, con esas bajas seguidas. */
function game({ streaks = [1], drop = 0 }: { streaks?: number[]; drop?: number } = {}) {
  const { rat } = testContent.enemies.kinds;
  if (!rat) throw new Error('Falta la Rat');
  const kinds = { rat, lucky: { ...rat, weaponDrop: drop } };
  const content: GameContent = {
    ...testContent,
    enemies: { kinds },
    floorWeapons: { ...testContent.floorWeapons, limit: COUNT },
  };
  const state = createSimulation(1);
  state.players = streaks.map((kills, id) => ({
    ...createPlayer(id as PlayerId, content),
    streak: { kills, left: 100 },
  }));
  const { floorWeapons } = state;
  return {
    state,
    floorWeapons,
    drop: (...events: SimulationEvent[]) => {
      dropWeapons(state, events, content);
    },
  };
}

describe('las que caen seguro', () => {
  it('lo que esperó de más vale para la próxima: no se atrasan', () => {
    const { floorWeapons, drop } = game();
    floorWeapons.waitedTicks = INTERVAL + 99;
    drop(killed());
    expect(floorWeapons.lying).toHaveLength(1);
    expect(floorWeapons.waitedTicks).toBe(100);
  });

  it('si nadie mata a nadie se juntan dos, no más', () => {
    const { floorWeapons, drop } = game();
    floorWeapons.waitedTicks = INTERVAL * 9;
    drop(killed(), killed(), killed());
    expect(floorWeapons.lying).toHaveLength(2);
    expect(floorWeapons.waitedTicks).toBe(0);
  });
});

describe('las de más', () => {
  it('cada tipo tiene su chance, y no atrasan a la segura', () => {
    const { floorWeapons, drop } = game({ drop: 0.1 });
    for (let i = 0; i < COUNT; i++) {
      floorWeapons.waitedTicks = 50;
      drop(killed([0], 'lucky'));
    }
    expect(floorWeapons.lying.length / COUNT).toBeCloseTo(0.1, 1);
    expect(floorWeapons.waitedTicks).toBe(51);
  });

  it('con chance cero no cae ninguna, y no se gasta azar', () => {
    const { state, floorWeapons, drop } = game();
    const { value } = state.random;
    drop(...Array.from({ length: 50 }, () => killed()));
    expect(floorWeapons.lying).toEqual([]);
    expect(state.random.value).toBe(value);
  });
});

describe('cuántas piezas traen', () => {
  const shares = (streaks: number[], killers: PlayerId[]) => {
    const { floorWeapons, drop } = game({ streaks, drop: 1 });
    drop(...Array.from({ length: COUNT }, () => killed(killers, 'lucky')));
    return [1, 2, 3].map(
      (count) => floorWeapons.lying.filter(({ pieces }) => pieces.length === count).length / COUNT,
    );
  };
  const expectShares = (actual: number[], expected: number[]) => {
    expected.forEach((share, index) => {
      expect(Math.abs((actual[index] ?? 0) - share)).toBeLessThan(0.03);
    });
  };
  const X1 = [0.7, 0.25, 0.05];
  const X2 = [0.35, 0.5, 0.15];
  const X3 = [0.15, 0.45, 0.4];

  it.each([
    [1, X1],
    [5, X1],
    [6, X2],
    [13, X2],
    [14, X3],
  ])('con %d bajas seguidas', (kills, expected) => {
    expectShares(shares([kills], [0]), expected);
  });

  it('en una baja compartida manda la Streak más alta entre los que la hicieron', () => {
    expectShares(shares([1, 6, 14], [0, 1]), X2);
  });

  it('si no es de nadie, las de x1', () => {
    expectShares(shares([14], []), X1);
  });
});
