import { expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { ratStretch } from './rat-stretch';

const { rat } = testContent.enemies;

it('avisa el brinco agachándose, y se queda así hasta saltar', () => {
  expect(ratStretch({ type: 'warning', ticks: 0 }, rat).y).toBe(1);
  const crouched = ratStretch({ type: 'warning', ticks: 8 }, rat);
  expect(crouched.y).toBeLessThan(0.7);
  expect(crouched.x).toBeGreaterThan(1.3);
  expect(ratStretch({ type: 'warning', ticks: 29 }, rat)).toEqual(crouched);
});

it('al saltar se estira, y corriendo queda normal', () => {
  expect(ratStretch({ type: 'airborne', ticks: 1, from: 0 }, rat).y).toBeGreaterThan(1);
  expect(ratStretch({ type: 'grounded' }, rat)).toEqual({ x: 1, y: 1 });
});
