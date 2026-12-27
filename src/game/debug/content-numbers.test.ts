import { expect, it } from 'vitest';
import type { GameContent } from '../../core/content/schemas';
import { contentNumbers, withNumber } from './content-numbers';

const content: GameContent = {
  players: { runSpeed: 165, bodyRadius: 8 },
  testRoom: { width: 640, height: 360 },
};

it('encuentra todos los números del contenido', () => {
  expect(contentNumbers(content)).toEqual([
    { path: 'players.runSpeed', value: 165 },
    { path: 'players.bodyRadius', value: 8 },
    { path: 'testRoom.width', value: 640 },
    { path: 'testRoom.height', value: 360 },
  ]);
});

it('cambia uno solo, sin tocar el original', () => {
  const changed = withNumber(content, 'players.runSpeed', 200);
  expect(changed.players).toEqual({ runSpeed: 200, bodyRadius: 8 });
  expect(content.players.runSpeed).toBe(165);
});

it.each([-1, Number.NaN])('rechaza %d, igual que en el archivo', (value) => {
  expect(() => withNumber(content, 'players.runSpeed', value)).toThrow('players.runSpeed');
});
