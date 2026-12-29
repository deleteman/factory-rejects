import type { Vector } from '../../core/math/vector';

const TURN = 2 * Math.PI;
const RISE_TICKS = 24;
const HEIGHT = 5.5;
const SWAY = { height: 2.5, ticks: 96 };
const SPIN_TICKS = 210;

/**
 * Cómo flota algo que espera en el piso, según hace cuántos pasos que se quedó quieto: cuánto se
 * despega, y hacia dónde mira mientras gira desde `startAngle`. Es solo lo que se ve.
 */
export function hover(ticks: number, startAngle: number): { lift: number; facing: Vector } {
  const rise = Math.min(1, ticks / RISE_TICKS);
  const sway = SWAY.height * Math.sin((ticks / SWAY.ticks) * TURN);
  const angle = startAngle + (ticks / SPIN_TICKS) * TURN;
  return { lift: rise * (HEIGHT + sway), facing: { x: Math.cos(angle), y: Math.sin(angle) } };
}
