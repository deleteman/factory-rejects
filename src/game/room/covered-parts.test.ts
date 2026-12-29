import { describe, expect, it } from 'vitest';
import type { RoomPiece } from '../../core/content/room-schema';
import { coveredParts, platformCovers } from './covered-parts';
import { pieceDepth } from './room-depth';

const RADIUS = 8;
// En la pantalla se ve de y = 176 a y = 260.
const area = { x: 100, y: 200, width: 64, height: 60 };
const covers = platformCovers({ height: 24, cells: [], areas: [area] }, RADIUS);

/** Un personaje de 40 × 40 con los pies en ese punto. */
const bodyAt = (x: number, feet: number, height = 0) => ({
  x: x - 20,
  y: feet - height - 36,
  width: 40,
  height: 40,
  depth: feet,
});

describe('lo tapado por una plataforma', () => {
  it('el que está pegado atrás tiene tapados los pies', () => {
    expect(coveredParts(bodyAt(130, 192), covers)).toEqual([
      { x: 110, y: 176, width: 40, height: 20 },
    ]);
  });

  it('en la esquina, solo se tapa el lado de la plataforma', () => {
    expect(coveredParts(bodyAt(100, 192), covers)).toEqual([
      { x: 100, y: 176, width: 20, height: 20 },
    ]);
  });

  it.each([
    ['adelante', bodyAt(130, 268)],
    ['parado encima', bodyAt(130, 220, 24)],
    ['encima, justo en el borde de atrás', bodyAt(130, 192.5, 24)],
    ['atrás y lejos', bodyAt(130, 150)],
  ])('%s no tiene nada tapado', (_name, body) => {
    expect(coveredParts(body, covers)).toEqual([]);
  });
});

describe('orden de las piezas', () => {
  const footprint = { x: 0, y: 84, width: 26, height: 16 };
  const box: RoomPiece = { sprite: 'caja', x: 13, y: 100, footprint };

  it('una caja a la que se sube tapa al de atrás, y no al que tiene encima', () => {
    const depth = pieceDepth({ ...box, top: 18 }, RADIUS);
    const touchingBehind = 84 - RADIUS;
    expect(depth).toBeGreaterThanOrEqual(touchingBehind);
    expect(depth).toBeLessThan(touchingBehind + 0.01);
  });

  it('las demás se ordenan por donde apoyan', () => {
    expect(pieceDepth(box, RADIUS)).toBe(100);
  });
});
