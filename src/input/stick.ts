import { clamp, vectorLength, type Vector } from '../core/math/vector';

// Ningún stick vuelve al centro exacto, y los gastados tampoco llegan al borde.
const DEAD_ZONE = 0.2;
const FULL_TILT = 0.95;

/** Limpia un stick. Mide la distancia al centro y no cada eje, para no pegar la mira a los ejes. */
export function readStick(x: number, y: number): Vector {
  const length = vectorLength({ x, y });
  if (length <= DEAD_ZONE) return { x: 0, y: 0 };
  const strength = clamp((length - DEAD_ZONE) / (FULL_TILT - DEAD_ZONE), 0, 1);
  return { x: (x / length) * strength, y: (y / length) * strength };
}
