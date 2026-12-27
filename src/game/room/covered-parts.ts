import type { Rect } from '../../core/collision/collision';
import type { Room } from '../../core/content/room-schema';
import { raisedDepth } from './room-depth';

/** Un personaje en la pantalla. `depth` dice quién lo tapa. */
export interface DrawnBody extends Rect {
  depth: number;
}

/** Los pedazos de un personaje que quedan tapados detrás de una plataforma. */
export function coveredParts(
  body: DrawnBody,
  { areas, height }: Room['platforms'],
  bodyRadius: number,
): Rect[] {
  return areas.flatMap((area) => {
    if (body.depth > raisedDepth(area, bodyRadius)) return [];
    // En la pantalla, una plataforma va desde su parte de arriba hasta el pie del frente.
    const left = Math.max(body.x, area.x);
    const top = Math.max(body.y, area.y - height);
    const right = Math.min(body.x + body.width, area.x + area.width);
    const bottom = Math.min(body.y + body.height, area.y + area.height);
    if (right <= left || bottom <= top) return [];
    return [{ x: left, y: top, width: right - left, height: bottom - top }];
  });
}
