import { expect, it } from 'vitest';
import { isOnFloor } from './is-on-floor';

const platforms = {
  ...{ height: 24, cells: [] },
  areas: [{ x: 100, y: 100, width: 64, height: 48 }],
};

it.each([
  ['lejos de todo', { x: 20, y: 20 }, true],
  ['arriba de una plataforma, que se ve corrida hacia arriba', { x: 120, y: 80 }, false],
  ['en su frente', { x: 120, y: 140 }, false],
  ['justo al pie', { x: 120, y: 148 }, true],
])('%s', (_name, point, expected) => {
  expect(isOnFloor(point, { platforms })).toBe(expected);
});
