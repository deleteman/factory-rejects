import { z } from 'zod';
import type { PlayerId } from '../../core/simulation/commands';

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
/** Sombra, medio, luz y borde. */
const shades = z.tuple([color, color, color, color]);
const colorsSchema = z.object({ p1: shades, p2: shades, p3: shades, p4: shades });

/** El color con el que se reconoce a un jugador: el tono con luz de su paleta. */
export function playerColor(data: unknown, id: PlayerId): number {
  const { p1, p2, p3, p4 } = colorsSchema.parse(data);
  const [, , light] = [p1, p2, p3, p4][id] ?? p1;
  return Number.parseInt(light.slice(1), 16);
}
