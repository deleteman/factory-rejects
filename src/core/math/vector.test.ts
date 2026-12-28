import { describe, expect, it } from 'vitest';
import { rotate, vectorLength } from './vector';

describe('girar un vector', () => {
  it('cero grados lo deja idéntico', () => {
    expect(rotate({ x: 0.6, y: -0.8 }, 0)).toEqual({ x: 0.6, y: -0.8 });
  });

  it.each([-45, -4, 4, 45])('%d grados, sin cambiar el largo', (degrees) => {
    const turned = rotate({ x: 10, y: 0 }, degrees);
    expect(vectorLength(turned)).toBeCloseTo(10, 9);
    const angle = (Math.atan2(turned.y, turned.x) * 180) / Math.PI;
    expect(Math.abs(angle - degrees)).toBeLessThan(0.2);
  });
});
