import { expect, it } from 'vitest';
import { biteStretch } from './bite-stretch';

it('primero abre la boca, después la cierra, y termina como estaba', () => {
  expect(biteStretch(0)).toEqual({ x: 1, y: 1 });
  expect(biteStretch(4).y).toBeGreaterThan(1.1);
  expect(biteStretch(9).y).toBeLessThan(0.9);
  expect(biteStretch(20)).toEqual({ x: 1, y: 1 });
});

it('si nunca comió, está como siempre', () => {
  expect(biteStretch(Infinity)).toEqual({ x: 1, y: 1 });
});
