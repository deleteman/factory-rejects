import type { Rect } from '../../src/core/collision/collision.ts';

export interface Grid {
  columns: number;
  cellWidth: number;
  cellHeight: number;
}

/**
 * El piso que ocupan las plataformas pintadas. Lo que se pinta es la parte de arriba, como se ve:
 * el piso que ocupa está una fila más abajo, y ahí se dibuja el frente.
 * Junta las columnas iguales. No junta las que arrancan en otra fila: cada área tapa desde la suya.
 */
export function platformAreas(
  cells: readonly (number | null)[],
  { columns, cellWidth, cellHeight }: Grid,
): Rect[] {
  const areas: Rect[] = [];
  const painted = (column: number, row: number) => (cells[row * columns + column] ?? null) !== null;
  const rows = cells.length / columns;
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      if (!painted(column, row)) continue;
      const start = row;
      while (row < rows && painted(column, row)) row++;
      const x = column * cellWidth;
      const y = (start + 1) * cellHeight;
      const height = (row - start) * cellHeight;
      const left = areas.find(
        (area) => area.x + area.width === x && area.y === y && area.height === height,
      );
      if (left) left.width += cellWidth;
      else areas.push({ x, y, width: cellWidth, height });
    }
  }
  return areas;
}
