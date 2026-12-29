import { describe, expect, it } from 'vitest';
import { rotate, turnTowards, vectorLength } from './vector';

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

describe('girar hacia otro vector', () => {
  it('gira hasta esos grados, para el lado más corto', () => {
    expect(turnTowards({ x: 10, y: 0 }, { x: 0, y: 5 }, 30)).toEqual(rotate({ x: 10, y: 0 }, 30));
    expect(turnTowards({ x: 10, y: 0 }, { x: 0, y: -5 }, 30)).toEqual(rotate({ x: 10, y: 0 }, -30));
  });

  it('no se pasa, y no cambia el largo', () => {
    expect(turnTowards({ x: 10, y: 0 }, { x: 3, y: 4 }, 80)).toEqual({ x: 6, y: 8 });
  });

  it('si ya apunta ahí, queda igual', () => {
    expect(turnTowards({ x: 10, y: 0 }, { x: 2, y: 0 }, 30)).toEqual({ x: 10, y: 0 });
  });
});
