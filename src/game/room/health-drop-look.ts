import type { Vector } from '../../core/math/vector';

/** Cuánto antes de desaparecer avisa, y desde cuándo se apura. */
const WARNING_TICKS = 90;
const HURRY_TICKS = 42;
const BLINK = { slow: 9, fast: 4 };

/** Si se ve en ese paso: antes de desaparecer titila. `ticks` cuenta desde que tocó el piso. */
export function isShown(ticks: number, duration: number): boolean {
  const left = duration - ticks;
  if (left > WARNING_TICKS) return true;
  const every = left > HURRY_TICKS ? BLINK.slow : BLINK.fast;
  return Math.floor(left / every) % 2 === 0;
}

/** De 0 a 0,5: cuánto se demora de frente. */
const LINGER = 0.35;

/** Hacia dónde mira la cruz mientras gira parejo hacia `facing`: de canto no se sabe qué es. */
export function lingerInFront({ x, y }: Vector): Vector {
  const angle = Math.atan2(y, x);
  const shown = angle - LINGER * Math.sin(2 * angle);
  return { x: Math.cos(shown), y: Math.sin(shown) };
}
