import { z } from 'zod';
import type { PlayerId } from '../../core/simulation/commands';

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
/** Sombra, medio, luz y borde. */
const shades = z.tuple([color, color, color, color]);
const colorsSchema = z.object({ p1: shades, p2: shades, p3: shades, p4: shades });

function parseColor(color: string): number {
  return Number.parseInt(color.slice(1), 16);
}

function shadesOf(data: unknown, id: PlayerId): readonly string[] {
  const { p1, p2, p3, p4 } = colorsSchema.parse(data);
  return [p1, p2, p3, p4][id] ?? p1;
}

/**
 * Pasa un personaje de los colores del primer jugador a los de otro. `pixels` va de a cuatro: rojo,
 * verde, azul y opacidad. Solo cambian los tonos exactos: el resto del dibujo queda igual.
 */
export function recolor(pixels: Uint8ClampedArray, data: unknown, id: PlayerId): void {
  const wanted = shadesOf(data, id).map(parseColor);
  const swaps = new Map(
    shadesOf(data, 0).map((shade, index) => [parseColor(shade), wanted[index] ?? 0]),
  );
  for (let at = 0; at < pixels.length; at += 4) {
    const [red = 0, green = 0, blue = 0, alpha = 0] = pixels.subarray(at, at + 4);
    const color = alpha === 0 ? undefined : swaps.get((red << 16) | (green << 8) | blue);
    if (color !== undefined) pixels.set([color >> 16, (color >> 8) & 0xff, color & 0xff], at);
  }
}

/** El color con el que se reconoce a un jugador: el tono con luz de su paleta. */
export function playerColor(data: unknown, id: PlayerId): number {
  const [, , light = ''] = shadesOf(data, id);
  return parseColor(light);
}

/** El borde claro de su personaje. El arma que lleva usa el mismo. */
export function playerBorder(data: unknown, id: PlayerId): number {
  const [, , , border = ''] = shadesOf(data, id);
  return parseColor(border);
}
