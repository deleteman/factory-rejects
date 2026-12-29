import { clamp, vectorLength, type Vector } from '../math/vector';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Por dónde no se pasa: los límites de la sala y lo que hay adentro. */
export interface Obstacles {
  width: number;
  height: number;
  solids: readonly Rect[];
}

// Apoyado contra un borde, el redondeo puede dejar un cuerpo metido una nada.
const TOUCHING = 1e-6;
// En un rincón alcanza con dos o tres empujones. Los demás son para huecos angostos.
const MAX_PUSHES = 8;

/** Lo que hay que mover un círculo para sacarlo de un rectángulo. En cero, si no se tocan. */
export function exitFrom({ x, y }: Vector, radius: number, solid: Rect): Vector {
  const right = solid.x + solid.width;
  const bottom = solid.y + solid.height;
  const away = { x: x - clamp(x, solid.x, right), y: y - clamp(y, solid.y, bottom) };
  const distance = vectorLength(away);
  if (distance >= radius) return { x: 0, y: 0 };
  if (distance > 0) {
    const scale = (radius - distance) / distance;
    return { x: away.x * scale, y: away.y * scale };
  }
  // El centro quedó adentro: sale por el lado más cercano.
  const toLeft = solid.x - radius - x;
  const toRight = right + radius - x;
  const toTop = solid.y - radius - y;
  const toBottom = bottom + radius - y;
  const horizontal = -toLeft < toRight ? toLeft : toRight;
  const vertical = -toTop < toBottom ? toTop : toBottom;
  return Math.abs(horizontal) < Math.abs(vertical)
    ? { x: horizontal, y: 0 }
    : { x: 0, y: vertical };
}

/** Cuánto se mete un círculo en un rectángulo. */
export function overlap(center: Vector, radius: number, solid: Rect): number {
  return vectorLength(exitFrom(center, radius, solid));
}

/** Si un círculo pisa un rectángulo. Apoyarse contra su borde no cuenta. */
export function overlaps(center: Vector, radius: number, solid: Rect): boolean {
  return overlap(center, radius, solid) > TOUCHING;
}

/** El empujón más grande: así, en la junta de dos paredes gana la de enfrente y no la esquina. */
function deepestPush(center: Vector, radius: number, solids: readonly Rect[]): Vector | null {
  let deepest: Vector | null = null;
  let depth = TOUCHING;
  for (const solid of solids) {
    const push = exitFrom(center, radius, solid);
    const length = vectorLength(push);
    if (length <= depth) continue;
    deepest = push;
    depth = length;
  }
  return deepest;
}

/**
 * Hasta dónde llega un cuerpo redondo que quiere ir de `from` a `to`. Contra un borde resbala.
 * Cada paso tiene que ser más corto que lo que mide un obstáculo.
 */
export function resolvePosition(
  from: Vector,
  to: Vector,
  radius: number,
  { width, height, solids }: Obstacles,
): Vector {
  const inside = ({ x, y }: Vector): Vector => ({
    x: clamp(x, radius, width - radius),
    y: clamp(y, radius, height - radius),
  });
  let position = inside(to);
  for (let pushes = 0; pushes <= MAX_PUSHES; pushes++) {
    const push = deepestPush(position, radius, solids);
    if (!push) return position;
    position = inside({ x: position.x + push.x, y: position.y + push.y });
  }
  // No entra: se queda donde estaba.
  return { ...from };
}

export function isInside({ x, y }: Vector, area: Rect): boolean {
  return x > area.x && x < area.x + area.width && y > area.y && y < area.y + area.height;
}

/**
 * En qué parte del camino, de 0 a 1, algo sin tamaño entra en un rectángulo al ir de `from` a `to`.
 * `null` si no entra. Salir de adentro no cuenta, pero arrancar apoyado en el borde e ir hacia adentro
 * sí, aunque el redondeo lo haya dejado metido una nada.
 */
export function entryInto(from: Vector, to: Vector, solid: Rect): number | null {
  const { horizontal, vertical } = crossings(from, to, solid);
  const enter = Math.max(horizontal.enter, vertical.enter);
  const exit = Math.min(horizontal.exit, vertical.exit);
  const length = vectorLength({ x: to.x - from.x, y: to.y - from.y });
  const touching = length > 0 ? TOUCHING / length : 0;
  return enter >= -touching && enter <= 1 && enter < exit ? Math.max(0, enter) : null;
}

/** Por cuánto se multiplica cada eje de lo que falta recorrer, si rebota en vez de entrar. */
export function bounceOff(from: Vector, to: Vector, solid: Rect) {
  const { horizontal, vertical } = crossings(from, to, solid);
  // Choca con el lado del eje en el que entra último. En una esquina exacta, con los dos.
  return {
    x: horizontal.enter >= vertical.enter ? -1 : 1,
    y: vertical.enter >= horizontal.enter ? -1 : 1,
  } as const;
}

/** Qué parte del camino ya hizo al entrar y al salir. Está adentro cuando entró en los dos ejes. */
function crossings(from: Vector, to: Vector, solid: Rect) {
  return {
    horizontal: crossing(from.x, to.x, solid.x, solid.width),
    vertical: crossing(from.y, to.y, solid.y, solid.height),
  };
}

function crossing(from: number, to: number, start: number, size: number) {
  const distance = to - from;
  if (distance === 0) {
    const inside = from > start && from < start + size;
    return inside ? { enter: -Infinity, exit: Infinity } : { enter: Infinity, exit: -Infinity };
  }
  const first = (start - from) / distance;
  const second = (start + size - from) / distance;
  return { enter: Math.min(first, second), exit: Math.max(first, second) };
}
