import { expect, it } from 'vitest';
import { testContent as content } from '../../core/content/test-content';
import { contentNumbers, withNumber } from './content-numbers';

it('encuentra los números del contenido, sin los de la sala', () => {
  expect(contentNumbers(content)).toEqual([
    { path: 'players.runSpeed', value: 165 },
    { path: 'players.bodyRadius', value: 8 },
    { path: 'players.handHeight', value: 12 },
    { path: 'players.jump.airSpeed', value: 190 },
    { path: 'players.jump.duration', value: 0.45 },
    { path: 'players.jump.height', value: 36 },
    { path: 'players.jump.landingSpeed', value: 110 },
    { path: 'players.jump.landingDuration', value: 0.3 },
    { path: 'chassis.pistol.shotsPerSecond', value: 3 },
    { path: 'chassis.pistol.muzzleDistance', value: 24 },
    { path: 'pieces.nail.speed', value: 600 },
    { path: 'pieces.nail.damage', value: 10 },
    { path: 'covers.health', value: 40 },
  ]);
});

it('cambia uno solo, sin tocar el original', () => {
  const changed = withNumber(content, 'players.runSpeed', 200);
  expect(changed.players).toEqual({ ...content.players, runSpeed: 200 });
  expect(content.players.runSpeed).toBe(165);
});

it.each([-1, Number.NaN])('rechaza %d, igual que en el archivo', (value) => {
  expect(() => withNumber(content, 'players.runSpeed', value)).toThrow('players.runSpeed');
});
