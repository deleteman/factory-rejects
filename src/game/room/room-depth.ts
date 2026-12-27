import type { Rect } from '../../core/collision/collision';
import type { RoomPiece } from '../../core/content/room-schema';

/**
 * Lo que está más abajo en la pantalla tapa a lo demás. Algo a lo que se puede subir se ordena por
 * su borde de atrás: tapa al que está detrás, pero no al que tiene encima.
 */
export function raisedDepth(area: Rect, bodyRadius: number): number {
  return area.y - bodyRadius;
}

export function pieceDepth({ y, footprint, top }: RoomPiece, bodyRadius: number): number {
  return footprint && top !== undefined ? raisedDepth(footprint, bodyRadius) : y;
}
