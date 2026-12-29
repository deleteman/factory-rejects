import { expect, it } from 'vitest';
import { hover } from './hover';

const ticks = Array.from({ length: 600 }, (_tick, index) => index);

it('arranca en el piso y mirando a donde cayó, sin saltos', () => {
  expect(hover(0, 0)).toEqual({ lift: 0, facing: { x: 1, y: 0 } });
  for (const tick of ticks) {
    expect(Math.abs(hover(tick + 1, 0).lift - hover(tick, 0).lift)).toBeLessThan(0.6);
  }
});

it('después sube y baja sin volver a tocar el piso', () => {
  const lifts = ticks.slice(60).map((tick) => hover(tick, 0).lift);
  expect(Math.min(...lifts)).toBeGreaterThanOrEqual(3);
  expect(Math.max(...lifts)).toBeLessThanOrEqual(8);
  expect(Math.max(...lifts) - Math.min(...lifts)).toBeGreaterThan(3);
});

it('da la vuelta entera', () => {
  const facings = ticks.map((tick) => hover(tick, Math.PI).facing);
  expect(facings[0]?.x).toBeCloseTo(-1);
  for (const axis of ['x', 'y'] as const) {
    const values = facings.map((facing) => facing[axis]);
    expect(Math.min(...values)).toBeLessThan(-0.99);
    expect(Math.max(...values)).toBeGreaterThan(0.99);
  }
});
