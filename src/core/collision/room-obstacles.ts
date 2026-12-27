import type { Room } from '../content/room-schema';
import type { Obstacles } from './collision';

/** Lo que frena a un cuerpo en una sala: sus límites y las piezas que ocupan piso. */
export function roomObstacles({ width, height, walls, covers, decorations }: Room): Obstacles {
  const pieces = [...walls, ...covers, ...decorations];
  return { width, height, solids: pieces.flatMap(({ footprint }) => footprint ?? []) };
}
