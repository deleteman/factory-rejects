import type { Rect } from '../../core/collision/collision';
import type { Room } from '../../core/content/room-schema';
import { raisedDepth } from './room-depth';

/** Un personaje en la pantalla. `depth` dice quién lo tapa. */
export interface DrawnBody extends Rect {
  depth: number;
}

/** Algo que tapa a lo que está más atrás, con el pedazo de pantalla que ocupa. */
export type Cover = DrawnBody;

/** En la pantalla, una plataforma va desde su parte de arriba hasta el pie del frente. */
export function platformCovers({ areas, height }: Room['platforms'], bodyRadius: number): Cover[] {
  return areas.map((area) => ({
    ...{ x: area.x, y: area.y - height, width: area.width, height: area.height + height },
    depth: raisedDepth(area, bodyRadius),
  }));
}

/** Los pedazos de un personaje que quedan tapados. */
export function coveredParts(body: DrawnBody, covers: readonly Cover[]): Rect[] {
  return covers.flatMap((cover) => {
    if (body.depth > cover.depth) return [];
    const left = Math.max(body.x, cover.x);
    const top = Math.max(body.y, cover.y);
    const right = Math.min(body.x + body.width, cover.x + cover.width);
    const bottom = Math.min(body.y + body.height, cover.y + cover.height);
    if (right <= left || bottom <= top) return [];
    return [{ x: left, y: top, width: right - left, height: bottom - top }];
  });
}
