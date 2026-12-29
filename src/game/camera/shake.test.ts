import { describe, expect, it } from 'vitest';
import { isInView, Shake, shakeWithin } from './shake';

const FRAME_MS = 1000 / 60;

function run(forces: readonly number[], strength = 1) {
  const shake = new Shake();
  for (const force of forces) shake.hit(force);
  return Array.from({ length: 60 }, () => shake.update(FRAME_MS, strength));
}
const farthest = (path: readonly { x: number; y: number }[]) =>
  Math.max(...path.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]));

describe('sacudida', () => {
  it('en cero no mueve nada, por fuerte que sea el golpe', () => {
    expect(farthest(run([1], 0))).toBe(0);
  });

  it('un golpe fuerte sacude más que uno chico, y a la mitad sacude menos', () => {
    expect(farthest(run([1]))).toBeGreaterThan(farthest(run([0.5])));
    expect(farthest(run([1], 0.5))).toBeLessThan(farthest(run([1])));
  });

  it('cien golpes a la vez no sacuden más que uno', () => {
    expect(run(Array.from({ length: 100 }, () => 0.8))).toEqual(run([0.8]));
  });

  it('se termina sola en medio segundo', () => {
    expect(farthest(run([1]).slice(30))).toBe(0);
  });
});

describe('lo que está en pantalla', () => {
  const screen = { width: 640, height: 360 };
  const scroll = { x: 100, y: 200 };

  it.each([
    ['en el medio', { x: 400, y: 400 }, true],
    ['justo en la esquina', { x: 100, y: 200 }, true],
    ['a la izquierda', { x: 99, y: 400 }, false],
    ['abajo', { x: 400, y: 561 }, false],
  ])('%s', (_name, point, seen) => {
    expect(isInView(point, scroll, screen)).toBe(seen);
  });
});

describe('contra los bordes de la sala', () => {
  const view = { screen: { width: 640, height: 360 }, room: { width: 1024, height: 600 } };

  it('se sacude para adentro', () => {
    expect(shakeWithin({ x: 0, y: 240 }, { x: -5, y: 4 }, view)).toEqual({ x: 5, y: 236 });
    expect(shakeWithin({ x: 100, y: 100 }, { x: -5, y: 4 }, view)).toEqual({ x: 95, y: 104 });
  });

  it('una sala más chica que la pantalla se sacude libre', () => {
    const small = { ...view, room: { width: 400, height: 300 } };
    expect(shakeWithin({ x: -120, y: -30 }, { x: -5, y: 4 }, small)).toEqual({ x: -125, y: -26 });
  });
});
