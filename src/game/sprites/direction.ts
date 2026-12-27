import type { Vector } from '../../core/math/vector';

/** Como se llaman las filas de las hojas, cada 45° desde la derecha y en sentido horario. */
const DIRECTIONS = [
  'derecha',
  'abajo-derecha',
  'abajo',
  'abajo-izquierda',
  'izquierda',
  'arriba-izquierda',
  'arriba',
  'arriba-derecha',
] as const;

export type DirectionName = (typeof DIRECTIONS)[number];

/** La dirección de la hoja más cercana a la que mira el personaje. */
export function directionName({ x, y }: Vector): DirectionName {
  const eighth = Math.round((Math.atan2(y, x) / (2 * Math.PI)) * DIRECTIONS.length);
  return DIRECTIONS[(eighth + DIRECTIONS.length) % DIRECTIONS.length] ?? 'abajo';
}
