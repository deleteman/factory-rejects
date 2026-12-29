import { z } from 'zod';
import scrapheap from '../../../content/biomas/the-scrapheap.json';

const share = z.number().min(0).max(1);
const channel = z.int().min(0).max(255);
/** Cuánto queda de rojo, de verde y de azul. */
const tintSchema = z.tuple([share, share, share]);

/** El color y la luz de un bioma. Solo cambia lo que se ve: no es parte de la partida. */
export const ambienceSchema = z.strictObject({
  /** Cuánta luz hay en la sala, sin contar las antorchas. */
  light: share,
  tints: z.strictObject({
    floor: tintSchema,
    platforms: tintSchema,
    walls: tintSchema,
    objects: tintSchema,
  }),
  /** El color de la luz de las antorchas. */
  torch: z.tuple([channel, channel, channel]),
});

type Ambience = z.infer<typeof ambienceSchema>;
export type Surface = keyof Ambience['tints'];

/** Por ahora hay un solo bioma. La luz se puede cambiar desde el panel de depuración. */
export const ambience: Ambience = ambienceSchema.parse(scrapheap);

function toColor(channels: readonly number[]): number {
  return channels.reduce((color, value) => color * 256 + Math.round(value), 0);
}

/** El tinte de una parte de la sala, con la luz que hay. */
export function surfaceTint({ tints, light }: Ambience, surface: Surface): number {
  return toColor(tints[surface].map((part) => part * light * 255));
}

export function torchColor({ torch }: Ambience): number {
  return toColor(torch);
}
