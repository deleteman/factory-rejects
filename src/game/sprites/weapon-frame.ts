import type { Vector } from '../../core/math/vector';

// La cámara mira a 45° desde arriba: en las hojas, lo que se aleja se ve más corto.
const DEPTH_SCALE = Math.SQRT1_2;

/**
 * El cuadro de un arma cuyo caño se ve hacia esa dirección de la pantalla. Los cuadros van en
 * sentido antihorario desde la derecha.
 */
export function weaponFrame({ x, y }: Vector, angles: number): number {
  const turn = Math.atan2(-y / DEPTH_SCALE, x) / (2 * Math.PI);
  return (Math.round(turn * angles) + angles) % angles;
}
