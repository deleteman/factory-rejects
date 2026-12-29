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
  const tangent = half + (half * half * half) / 3;
  const scale = 1 + tangent * tangent;
  const cosine = (1 - tangent * tangent) / scale;
  const sine = (2 * tangent) / scale;
  return { x: x * cosine - y * sine, y: x * sine + y * cosine };
}

/** Positivo si el segundo queda hacia el lado en el que gira `rotate`. */
export function cross(one: Vector, other: Vector): number {
  return one.x * other.y - one.y * other.x;
}

export function dot(one: Vector, other: Vector): number {
  return one.x * other.x + one.y * other.y;
}

/** `rotate` es exacto en giros cortos: uno largo se hace de a pedazos. */
const SMALL_TURN = 15;

/** Como `rotate`, para giros de cualquier largo. */
export function rotateFar(vector: Vector, degrees: number): Vector {
  const parts = Math.ceil(Math.abs(degrees) / SMALL_TURN);
  let turned = vector;
  for (let part = 0; part < parts; part++) turned = rotate(turned, degrees / parts);
  return turned;
}

/** Gira un vector hacia `way`, hasta esos grados y sin pasarse. El largo no cambia. */
export function turnTowards(vector: Vector, way: Vector, degrees: number): Vector {
  const side = Math.sign(cross(vector, way));
  if (side === 0) return vector;
  const turned = rotate(vector, side * degrees);
  if (Math.sign(cross(turned, way)) === side) return turned;
  const scale = vectorLength(vector) / vectorLength(way);
  return { x: way.x * scale, y: way.y * scale };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
