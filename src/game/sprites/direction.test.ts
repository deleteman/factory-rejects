import { expect, it } from 'vitest';
import { directionName } from './direction';

it.each([
  ['abajo', 0, 1],
  ['abajo-derecha', 1, 1],
  ['derecha', 1, 0],
  ['arriba-derecha', 1, -1],
  ['arriba', 0, -1],
  ['arriba-izquierda', -1, -1],
  ['izquierda', -1, 0],
  ['abajo-izquierda', -1, 1],
])('mira hacia %s', (name, x, y) => {
  expect(directionName({ x, y })).toBe(name);
});

it('elige la dirección más cercana', () => {
  expect(directionName({ x: 1, y: 0.3 })).toBe('derecha');
  expect(directionName({ x: 1, y: 0.6 })).toBe('abajo-derecha');
});
