export interface Vector {
  x: number;
  y: number;
}

/** Math.hypot puede variar entre navegadores; Math.sqrt no. */
export function vectorLength({ x, y }: Vector): number {
  return Math.sqrt(x * x + y * y);
}

/** Acorta el vector a `maxLength`, sin cambiar los que ya son más cortos. */
export function limitLength(vector: Vector, maxLength: number): Vector {
  const length = vectorLength(vector);
  if (length <= maxLength) return vector;
  return { x: (vector.x / length) * maxLength, y: (vector.y / length) * maxLength };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
