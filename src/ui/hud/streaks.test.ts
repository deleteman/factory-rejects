import { expect, it } from 'vitest';
import type { PlayerId } from '../../core/simulation/commands';
import { testContent } from '../../core/content/test-content';
import { skullsFor } from './streaks';

const player = (id: PlayerId, kills: number, health = 100) => ({
  ...{ id, health },
  streak: { kills, left: 100 },
});
const killed = (killers: PlayerId[]) => ({ killers, position: { x: 50, y: 90 }, height: 24 });

it('una baja compartida suelta una calavera para cada uno, una al lado de la otra', () => {
  const skulls = skullsFor(
    killed([0, 2]),
    ([0, 1, 2] as const).map((id) => player(id, 1)),
    testContent,
  );
  expect(skulls).toEqual([
    { playerId: 0, small: false, from: { x: 42.5, y: 54 } },
    { playerId: 2, small: false, from: { x: 57.5, y: 54 } },
  ]);
});

it('en x2 y x3 son chicas, según la Streak de cada uno', () => {
  const players = [player(0, 5), player(1, 6), player(2, 14)];
  const skulls = skullsFor(killed([0, 1, 2]), players, testContent);
  expect(skulls.map(({ small }) => small)).toEqual([false, true, true]);
});

it('a un caído no le sale ninguna: no le suma', () => {
  expect(skullsFor(killed([0]), [player(0, 0, 0)], testContent)).toEqual([]);
});
