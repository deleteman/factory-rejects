import { describe, expect, it } from 'vitest';
import { createRandom, nextRandom } from './random';

function sequence(seed: number, length: number): number[] {
  const random = createRandom(seed);
  return Array.from({ length }, () => nextRandom(random));
}

describe('azar con semilla', () => {
  it('la misma semilla da siempre la misma secuencia', () => {
    expect(sequence(7, 100)).toEqual(sequence(7, 100));
  });

  it('otra semilla da otra secuencia', () => {
    expect(sequence(7, 10)).not.toEqual(sequence(8, 10));
  });

  it('una copia del estado sigue la secuencia desde el mismo punto', () => {
    const random = createRandom(7);
    nextRandom(random);
    const copy = { ...random };
    expect(nextRandom(copy)).toBe(nextRandom(random));
  });

  it('reparte parejo entre 0 y 1, sin llegar a 1', () => {
    const buckets = Array.from({ length: 10 }, () => 0);
    for (const value of sequence(7, 10_000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
      const bucket = Math.floor(value * 10);
      buckets[bucket] = (buckets[bucket] ?? 0) + 1;
    }
    for (const count of buckets) expect(Math.abs(count - 1000)).toBeLessThan(150);
  });
});
