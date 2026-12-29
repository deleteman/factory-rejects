import { describe, expect, it } from 'vitest';
import { vectorLength } from '../core/math/vector';
import { readStick } from './stick';

describe('zona muerta del stick', () => {
  it('ignora un stick que quedó apenas corrido, hacia cualquier lado', () => {
    expect(readStick(0.1, 0)).toEqual({ x: 0, y: 0 });
    expect(readStick(-0.13, 0.13)).toEqual({ x: 0, y: 0 });
  });

  it('arranca desde cero al salir de la zona muerta, sin pegar un salto', () => {
    const { x } = readStick(0.21, 0);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(0.05);
  });

  it('a medias da un valor intermedio, para caminar más lento', () => {
    const { x } = readStick(0.6, 0);
    expect(x).toBeGreaterThan(0.4);
    expect(x).toBeLessThan(0.7);
  });

  it('llega al máximo aunque el stick gastado no toque el borde', () => {
    expect(vectorLength(readStick(0.96, 0))).toBeCloseTo(1);
  });

  it('en diagonal no pasa del máximo y conserva la dirección', () => {
    const { x, y } = readStick(1, -1);
    expect(vectorLength({ x, y })).toBeCloseTo(1);
    expect(x).toBeCloseTo(-y);
  });

  it('una dirección casi recta no se pega al eje', () => {
    expect(readStick(0.9, 0.1).y).toBeGreaterThan(0);
  });
});
