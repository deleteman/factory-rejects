import type { Vector } from '../math/vector';
import { vectorLength } from '../math/vector';

/** Qué parte de lo que falta recorre en cada paso: sale rápido y frena solo. */
const RATE = 0.25;
/** Menos que esto no se nota. */
const REST = 0.5;

/** Un empujón de esa distancia, alejándose de `from`. Desde el mismo punto exacto, a la derecha. */
export function pushAway(from: Vector, to: Vector, distance: number): Vector {
  const way = { x: to.x - from.x, y: to.y - from.y };
  const length = vectorLength(way);
  if (length === 0) return { x: distance, y: 0 };
  return { x: (way.x / length) * distance, y: (way.y / length) * distance };
}

/** Separa lo que un empujón mueve en este paso de lo que le queda por mover. */
export function advancePush(push: Vector): { step: Vector; left: Vector } {
  if (vectorLength(push) < REST) return { step: push, left: { x: 0, y: 0 } };
  const step = { x: push.x * RATE, y: push.y * RATE };
  return { step, left: { x: push.x - step.x, y: push.y - step.y } };
}
