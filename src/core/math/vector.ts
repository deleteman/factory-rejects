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

/**
 * Gira un vector, hasta 90 grados para cada lado. Math.sin y Math.cos pueden variar entre navegadores,
 * así que solo usa cuentas exactas: la tangente de medio ángulo sale aproximada, con un error de
 * menos de medio grado, y el largo no cambia.
 */
export function rotate({ x, y }: Vector, degrees: number): Vector {
  const half = (degrees * Math.PI) / 360;
  const tangent = half + half ** 3 / 3;
  const scale = 1 + tangent * tangent;
  const cosine = (1 - tangent * tangent) / scale;
  const sine = (2 * tangent) / scale;
  return { x: x * cosine - y * sine, y: x * sine + y * cosine };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
