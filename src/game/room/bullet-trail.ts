import type { Vector } from '../../core/math/vector';
import { distanceBetween } from '../../core/navigation/chase-field';

/** Desde dónde viene derecho, y hacia dónde iba. */
export interface TrailStart {
  from: Vector;
  velocity: Vector;
}

/** Coseno del giro que la corta. Uno de Magnet dobla de a poco, y uno que rebota, de golpe. */
const SAME_WAY = 0.8;

/** Una estela nueva al salir y en cada rebote: si no, atravesaría la pared. */
export function trailStart(
  known: TrailStart | undefined,
  { position, velocity }: { position: Vector; velocity: Vector },
): TrailStart {
  const now = { from: { ...position }, velocity: { ...velocity } };
  if (!known) return now;
  const { x, y } = known.velocity;
  const lengths = Math.hypot(x, y) * Math.hypot(velocity.x, velocity.y);
  const same = x * velocity.x + y * velocity.y > SAME_WAY * lengths;
  return same ? { from: known.from, velocity: now.velocity } : now;
}

/** De 0 a 1, cuánto de la estela entero entra en lo que ya voló. */
export function trailLength({ from }: TrailStart, position: Vector, full: number): number {
  return Math.min(1, distanceBetween(from, position) / full);
}
