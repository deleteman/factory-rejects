import { describe, expect, it } from 'vitest';
import { secondsToTicks } from './simulation-constants';

describe('secondsToTicks', () => {
  it.each([
    ['aterrizaje más lento', 0.3, 18],
    ['Streak x1', 2.5, 150],
    ['regreso de un jugador caído', 5, 300],
  ])('convierte %s (%d s) a %d pasos', (_name, seconds, ticks) => {
    expect(secondsToTicks(seconds)).toBe(ticks);
  });
});
