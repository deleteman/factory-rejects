import { expect, it } from 'vitest';
import { weaponFrame } from './weapon-frame';

it.each([
  ['derecha', { x: 1, y: 0 }, 0],
  ['arriba', { x: 0, y: -1 }, 8],
  ['izquierda', { x: -1, y: 0 }, 16],
  ['abajo', { x: 0, y: 1 }, 24],
])('hacia %s', (_name, direction, frame) => {
  expect(weaponFrame(direction, 32)).toBe(frame);
});

it('en diagonal compensa que la hoja se dibujó con la cámara inclinada', () => {
  // A 45° en la pantalla le toca el cuadro girado unos 55°, que se ve a 45°.
  expect(weaponFrame({ x: Math.SQRT1_2, y: -Math.SQRT1_2 }, 32)).toBe(5);
});

it('apenas por debajo de la derecha, da la vuelta al último cuadro', () => {
  expect(weaponFrame({ x: 1, y: 0.15 }, 32)).toBe(31);
});
