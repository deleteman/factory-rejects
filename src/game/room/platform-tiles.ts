import type { Rect } from '../../core/collision/collision';
import type { Room } from '../../core/content/room-schema';

export const PLATFORM_SHADOW = 'escenario/platform_shadow';
const FRONT = 'escenario/platform_front';
const EDGE_LEFT = 'escenario/platform_edge_left';
const EDGE_RIGHT = 'escenario/platform_edge_right';
const EDGE_TOP = 'escenario/platform_edge_top';

/** Las piezas que el juego agrega alrededor de lo pintado en Tiled. */
export const PLATFORM_SPRITES = [PLATFORM_SHADOW, FRONT, EDGE_LEFT, EDGE_RIGHT, EDGE_TOP] as const;

/** Una pieza de una celda. `x` e `y` son su esquina de abajo a la izquierda. */
export interface PlatformTile {
  sprite: string;
  x: number;
  y: number;
  /** La plataforma a la que pertenece: de ella sale a quién tapa. */
  area: Rect;
}

type Face = 'top' | 'front' | undefined;

/** Las celdas que se ven de las plataformas: la parte de arriba, su frente y el contorno negro. */
export function platformTiles({ floor, platforms }: Room): PlatformTile[] {
  const { columns, cellWidth, cellHeight, sprites } = floor;
  const { cells, areas } = platforms;
  const topAt = (column: number, row: number) =>
    column < 0 || column >= columns ? undefined : sprites[cells[row * columns + column] ?? -1];
  const faceAt = (column: number, row: number): Face => {
    if (topAt(column, row) !== undefined) return 'top';
    return topAt(column, row - 1) === undefined ? undefined : 'front';
  };

  const tilesOf = (area: Rect, column: number, row: number): PlatformTile[] => {
    const face = faceAt(column, row);
    // Entre un frente y la parte de arriba de al lado va una sola línea: la pone la de arriba.
    const hasEdge = (neighbor: Face) => neighbor !== face && !(face === 'front' && neighbor);
    const names = [topAt(column, row) ?? FRONT];
    if (face === 'top' && faceAt(column, row - 1) !== 'top') names.push(EDGE_TOP);
    if (hasEdge(faceAt(column - 1, row))) names.push(EDGE_LEFT);
    if (hasEdge(faceAt(column + 1, row))) names.push(EDGE_RIGHT);
    const [x, y] = [column * cellWidth, (row + 1) * cellHeight];
    return names.map((sprite) => ({ sprite, x, y, area }));
  };

  return areas.flatMap((area) => {
    const first = { column: area.x / cellWidth, row: area.y / cellHeight - 1 };
    const across = Array.from({ length: area.width / cellWidth }, (_, i) => first.column + i);
    // Una fila más que lo que ocupa: el frente.
    const down = Array.from({ length: area.height / cellHeight + 1 }, (_, i) => first.row + i);
    return down.flatMap((row) => across.flatMap((column) => tilesOf(area, column, row)));
  });
}
