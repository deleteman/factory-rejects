import { expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { contentOf } from '../../core/simulation/enemies/enemy-kind';
import { enemyStretch } from './enemy-stretch';

const rat = contentOf({ kind: 'rat' }, testContent);

it('avisa el brinco agachándose, y se queda así hasta saltar', () => {
  expect(enemyStretch({ type: 'warning', ticks: 0 }, rat).y).toBe(1);
  const crouched = enemyStretch({ type: 'warning', ticks: 8 }, rat);
  expect(crouched.y).toBeLessThan(0.7);
  expect(crouched.x).toBeGreaterThan(1.3);
  expect(enemyStretch({ type: 'warning', ticks: 29 }, rat)).toEqual(crouched);
});

it('al saltar se estira, y corriendo queda normal', () => {
  expect(enemyStretch({ type: 'airborne', ticks: 1, from: 0 }, rat).y).toBeGreaterThan(1);
  expect(enemyStretch({ type: 'grounded' }, rat)).toEqual({ x: 1, y: 1 });
});
