import { expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { jumpStretch } from './jump-stretch';

const { players } = testContent;

it('en el piso no se deforma', () => {
  expect(jumpStretch({ type: 'grounded' }, players)).toEqual({ x: 1, y: 1 });
});

it('al despegar se estira a lo alto, y al caer se aplasta', () => {
  const up = jumpStretch({ type: 'airborne', ticks: 1, from: 0 }, players);
  expect(up.y).toBeGreaterThan(1);
  expect(up.x).toBeLessThan(1);
  const down = jumpStretch({ type: 'landing', ticks: 0 }, players);
  expect(down.y).toBeLessThan(1);
  expect(down.x).toBeGreaterThan(1);
});

it('termina el aterrizaje con su forma normal', () => {
  expect(jumpStretch({ type: 'landing', ticks: 17 }, players)).toEqual({ x: 1, y: 1 });
});
