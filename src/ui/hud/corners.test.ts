import { expect, it } from 'vitest';
import { hidesSomeone, panelCorner, streakCorner } from './corners';

const SCREEN = { width: 640, height: 360 };
const PANEL = { width: 160, height: 60 };

it('cada jugador tiene su esquina', () => {
  const corners = [0, 1, 2, 3].map((index) => panelCorner(index, SCREEN, PANEL));
  expect(corners.map(({ x, y }) => [x, y])).toEqual([
    [4, 4],
    [476, 4],
    [4, 296],
    [476, 296],
  ]);
});

it('la Streak va al lado del panel, y arriba al centro queda lugar para la vida del jefe', () => {
  const places = [0, 1, 2, 3].map((index) =>
    streakCorner(index, panelCorner(index, SCREEN, PANEL), { width: 58, height: 60 }),
  );
  expect(places.map(({ x, y }) => [x, y])).toEqual([
    [166, 4],
    [416, 4],
    [166, 296],
    [416, 296],
  ]);
});

it('sabe si tapa a alguien, contando el cuerpo y no solo los pies', () => {
  const panel = panelCorner(0, SCREEN, PANEL);
  expect(hidesSomeone(panel, [{ x: 80, y: 40 }])).toBe(true);
  // Pisa debajo del panel, y la cabeza queda detrás.
  expect(hidesSomeone(panel, [{ x: 80, y: 90 }])).toBe(true);
  expect(hidesSomeone(panel, [{ x: 80, y: 100 }])).toBe(false);
  expect(hidesSomeone(panel, [{ x: 170, y: 40 }])).toBe(true);
  expect(hidesSomeone(panel, [{ x: 180, y: 40 }])).toBe(false);
  expect(hidesSomeone(panel, [])).toBe(false);
});
