import { expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { dropLook } from './drop-look';

const mark = { x: 100, y: 200 };
const at = (left: number, support = 0) =>
  dropLook({ comeback: { left, mark, arriving: false } }, testContent, { support, screenTop: 50 });

it('mientras espera, sigue tirado donde cayó', () => {
  expect(at(22)).toBeNull();
  expect(dropLook({ comeback: null }, testContent, { support: 0, screenTop: 50 })).toBeNull();
});

it('empieza con los pies afuera de la pantalla', () => {
  expect(mark.y - (at(21)?.height ?? NaN)).toBeLessThan(50);
  expect(mark.y - (at(17)?.height ?? NaN)).toBeGreaterThan(50 - 10);
});

it('en lo último de la espera cae sobre su marca, cada vez más rápido', () => {
  const heights = [21, 14, 7, 0].map((left) => at(left)?.height ?? NaN);
  const steps = heights.slice(1).map((height, index) => (heights[index] ?? NaN) - height);
  expect(steps).toEqual(steps.toSorted((a, b) => a - b));
  expect(at(0)).toEqual({ ...mark, height: 0 });
});

it('termina donde va a pisar, también arriba de una plataforma', () => {
  expect(at(0, 24)?.height).toBe(24);
});
