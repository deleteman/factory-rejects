import { describe, expect, it } from 'vitest';
import type { Vector } from '../math/vector';
import { createRandom, nextRandom } from '../random/random';
import { entryInto, overlap, resolvePosition, type Obstacles, type Rect } from './collision';

const RADIUS = 8;
const STEP = 190 / 60;

function area(...solids: Rect[]): Obstacles {
  return { width: 400, height: 300, solids };
}

const box = { x: 100, y: 100, width: 40, height: 20 };

/** Camina siempre para el mismo lado y devuelve dónde estuvo en cada paso. */
function walk(start: Vector, direction: Vector, obstacles: Obstacles, ticks = 120): Vector[] {
  const path = [start];
  for (let tick = 0; tick < ticks; tick++) {
    const from = path.at(-1) ?? start;
    const to = { x: from.x + direction.x * STEP, y: from.y + direction.y * STEP };
    path.push(resolvePosition(from, to, RADIUS, obstacles));
  }
  return path;
}

const last = (path: Vector[]) => path.at(-1) ?? { x: NaN, y: NaN };

describe('chocar con una caja', () => {
  it.each([
    ['la izquierda', { x: 60, y: 110 }, { x: 1, y: 0 }, { x: 92, y: 110 }],
    ['la derecha', { x: 180, y: 110 }, { x: -1, y: 0 }, { x: 148, y: 110 }],
    ['arriba', { x: 120, y: 60 }, { x: 0, y: 1 }, { x: 120, y: 92 }],
    ['abajo', { x: 120, y: 160 }, { x: 0, y: -1 }, { x: 120, y: 128 }],
  ])('desde %s, frena apoyado contra el borde', (_name, start, direction, end) => {
    const { x, y } = last(walk(start, direction, area(box), 40));
    expect(x).toBeCloseTo(end.x, 5);
    expect(y).toBeCloseTo(end.y, 5);
  });

  it('en diagonal, resbala a lo largo del borde', () => {
    const path = walk({ x: 105, y: 92 }, { x: 0.6, y: 0.8 }, area(box), 10);
    expect(last(path).x).toBeCloseTo(105 + 0.6 * STEP * 10, 5);
    expect(last(path).y).toBeCloseTo(92, 5);
  });

  it('una esquina rozada de costado lo desvía, no lo traba', () => {
    // El centro pasa por afuera de la caja, pero el cuerpo no entra sin correrse.
    const path = walk({ x: 60, y: 95 }, { x: 1, y: 0 }, area(box), 60);
    expect(last(path).x).toBeGreaterThan(200);
  });
});

describe('esquinas y juntas', () => {
  it('no se engancha en la junta de dos paredes pegadas', () => {
    const wall = [0, 1, 2, 3].map((i) => ({ x: i * 64, y: 100, width: 64, height: 17 }));
    const path = walk({ x: 20, y: 125 }, { x: 0.6, y: -0.8 }, area(...wall), 60);
    path.slice(1).forEach((point, index) => {
      expect(point.x - (path[index]?.x ?? 0)).toBeCloseTo(0.6 * STEP, 5);
      expect(point.y).toBeCloseTo(125, 5);
    });
  });

  it('en un rincón se queda quieto, sin temblar', () => {
    const corner = [
      { x: 100, y: 0, width: 20, height: 200 },
      { x: 0, y: 100, width: 200, height: 20 },
    ];
    const path = walk({ x: 60, y: 60 }, { x: 0.6, y: 0.8 }, area(...corner));
    expect(last(path).x).toBeCloseTo(92, 5);
    expect(last(path).y).toBeCloseTo(92, 5);
  });

  it('entre una pared y el límite de la sala, tampoco se sale', () => {
    const wall = { x: 0, y: 270, width: 400, height: 10 };
    const path = walk({ x: 100, y: 250 }, { x: 0, y: 1 }, area(wall));
    expect(last(path).y).toBeCloseTo(262, 5);
  });

  it('de un hueco donde no entra, se puede salir', () => {
    const gap = [
      { x: 100, y: 100, width: 40, height: 40 },
      { x: 151, y: 100, width: 40, height: 40 },
    ];
    const inside = last(walk({ x: 143, y: 60 }, { x: 0, y: 1 }, area(...gap)));
    expect(inside.y).toBeLessThan(100);
    const out = last(walk(inside, { x: 0, y: -1 }, area(...gap), 10));
    expect(out.y).toBeLessThan(inside.y - 20);
  });
});

it('si algo aparece encima de un jugador, lo empuja afuera', () => {
  const start = { x: 105, y: 110 };
  expect(overlap(resolvePosition(start, start, RADIUS, area(box)), RADIUS, box)).toBeLessThan(1e-5);
});

it('dar vueltas al azar entre muchas cajas nunca atraviesa ninguna', () => {
  const random = createRandom(7);
  const between = (min: number, max: number) => min + nextRandom(random) * (max - min);
  const boxes = Array.from({ length: 25 }, () => ({
    x: between(30, 350),
    y: between(30, 260),
    width: between(8, 60),
    height: between(8, 30),
  }));
  const obstacles = area(...boxes);
  let position = { x: 10, y: 10 };
  for (let turn = 0; turn < 400; turn++) {
    const [x, y] = [between(-1, 1), between(-1, 1)];
    const length = Math.sqrt(x * x + y * y);
    const path = walk(position, { x: x / length, y: y / length }, obstacles, 25);
    for (const point of path) {
      for (const solid of boxes) expect(overlap(point, RADIUS, solid)).toBeLessThan(1e-5);
    }
    position = last(path);
  }
});

describe('un tiro contra una caja', () => {
  it.each([
    ['entra por un lado', { x: 95, y: 110 }, { x: 105, y: 110 }, 0.5],
    ['la cruza entera en un paso', { x: 90, y: 110 }, { x: 140, y: 110 }, 0.2],
    ['entra en diagonal', { x: 95, y: 95 }, { x: 105, y: 105 }, 0.5],
    ['no llega', { x: 80, y: 110 }, { x: 90, y: 110 }, null],
    ['pasa al lado', { x: 90, y: 90 }, { x: 150, y: 90 }, null],
    ['pasa cerca de una esquina', { x: 90, y: 105 }, { x: 105, y: 90 }, null],
    ['ya estaba adentro y sale', { x: 120, y: 110 }, { x: 160, y: 110 }, null],
    ['se aleja desde el borde', { x: 140, y: 110 }, { x: 150, y: 110 }, null],
  ])('%s', (_name, from, to, expected) => {
    expect(entryInto(from, to, box)).toBe(expected);
  });

  it('arrancar metido una nada en el borde, por redondeo, cuenta como tocarlo', () => {
    const from = { x: 100 + 1e-12, y: 110 };
    expect(entryInto(from, { x: 105, y: 110 }, box)).toBe(0);
    expect(entryInto(from, { x: 95, y: 110 }, box)).toBeNull();
    expect(entryInto({ x: 101, y: 110 }, { x: 105, y: 110 }, box)).toBeNull();
    expect(entryInto(from, from, box)).toBeNull();
  });
});
