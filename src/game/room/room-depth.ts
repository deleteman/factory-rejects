import type { Rect } from '../../core/collision/collision';
import type { RoomPiece } from '../../core/content/room-schema';

// Los personajes y las piezas se ordenan por su altura en la pantalla, que nunca es negativa.
export const FLOOR_DEPTH = -1;
/** Las juntas de las baldosas. */
export const JOINT_DEPTH = -0.99;
/** Las cintas y la placa de las prensas: son piso. */
export const HAZARD_DEPTH = -0.97;
export const STAIN_DEPTH = -0.95;
/** Los huesos en el piso, con su contorno un poco más atrás. No tapan el charco de quien los dejó. */
export const BONES_DEPTH = -0.935;
/** Encima de las manchas y de los huesos: es lo que hay que ver. */
export const PUDDLE_DEPTH = -0.93;
/** De las piezas. Encima del piso, y debajo de la sombra de los personajes. */
export const SHADOW_DEPTH = -0.9;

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
