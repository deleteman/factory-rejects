import { clamp, type Vector } from '../core/math/vector';

const RISE = { ticks: 10, height: 10 };
const FADE = { from: 52, ticks: 14 };
const MARGIN = 2;

interface Size {
  width: number;
  height: number;
}

/** Cómo se ve el cartel de un arma recién agarrada, según hace cuántos pasos. `null` si ya se fue. */
export function pickupLook(age: number): { lift: number; alpha: number } | null {
  const alpha = Math.min(1, 1 - (age - FADE.from) / FADE.ticks);
  if (alpha <= 0) return null;
  // Sube rápido y frena, para que se lea quieto.
  const left = 1 - Math.min(1, age / RISE.ticks);
  return { lift: RISE.height * (1 - left * left), alpha };
}

/** La esquina de un cartel con el medio de su borde de abajo en ese punto, sin salir de la pantalla. */
export function signCorner({ x, y }: Vector, label: Size, screen: Vector & Size): Vector {
  const within = (corner: number, start: number, room: number) =>
    Math.round(clamp(corner, start + MARGIN, start + room - MARGIN));
  return {
    x: within(x - label.width / 2, screen.x, screen.width - label.width),
    y: within(y - label.height, screen.y, screen.height - label.height),
  };
}
