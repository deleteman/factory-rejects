import { describe, expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { platformTiles } from './platform-tiles';

const floor = { cellWidth: 32, cellHeight: 24, columns: 4, sprites: ['losa'], cells: [] };

/** Qué piezas quedan en cada celda, por columna y fila. */
function tilesIn(rows: string[], areas: [number, number, number, number][]) {
  const cells = Array.from(rows.join(''), (cell) => (cell === '#' ? 0 : null));
  const platforms = {
    height: 24,
    cells,
    areas: areas.map(([x, y, width, height]) => ({ x, y, width, height })),
  };
  const found: Record<string, string[]> = {};
  for (const { sprite, x, y } of platformTiles({ ...testContent.room, floor, platforms })) {
    const name = sprite.replace('escenario/platform_', '');
    (found[`${x / 32},${y / 24 - 1}`] ??= []).push(name);
  }
  return found;
}

describe('piezas de una plataforma', () => {
  it('lleva contorno alrededor y el frente una fila más abajo', () => {
    expect(tilesIn(['....', '.##.', '....'], [[32, 48, 64, 24]])).toEqual({
      '1,1': ['losa', 'edge_top', 'edge_left'],
      '2,1': ['losa', 'edge_top', 'edge_right'],
      '1,2': ['front', 'edge_left'],
      '2,2': ['front', 'edge_right'],
    });
  });

  it('entre un frente y la losa de al lado va una sola línea', () => {
    const tiles = tilesIn(
      ['....', '.##.', '..#.', '....'],
      [
        [32, 48, 32, 24],
        [64, 48, 32, 48],
      ],
    );
    expect(tiles['1,2']).toEqual(['front', 'edge_left']);
    expect(tiles['2,2']).toEqual(['losa', 'edge_left', 'edge_right']);
  });

  it('sin plataformas no hay piezas', () => {
    expect(tilesIn(['....'], [])).toEqual({});
  });
});
