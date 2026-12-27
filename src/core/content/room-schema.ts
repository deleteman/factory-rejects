import { z } from 'zod';

const pixels = z.number().positive();
const pointSchema = z.strictObject({ x: z.number(), y: z.number() });

/** Una pieza de la sala. `x` e `y` son el punto donde apoya: el medio de su borde de abajo. */
const pieceSchema = z.strictObject({
  sprite: z.string(),
  ...pointSchema.shape,
  /** El pedazo de piso que ocupa, en la sala. Sin esto, se le pasa por encima. */
  footprint: z.strictObject({ ...pointSchema.shape, width: pixels, height: pixels }).optional(),
});

/** El formato propio de sala: el juego nunca lee archivos de Tiled. */
export const roomSchema = z.strictObject({
  width: pixels,
  height: pixels,
  floor: z.strictObject({
    cellWidth: pixels,
    cellHeight: pixels,
    columns: z.int().positive(),
    sprites: z.array(z.string()),
    /** Por filas, el número de cada baldosa en `sprites`, o `null` si no hay piso. */
    cells: z.array(z.int().nonnegative().nullable()),
  }),
  walls: z.array(pieceSchema),
  covers: z.array(pieceSchema),
  decorations: z.array(pieceSchema),
  /** Dónde aparece cada uno de los cuatro jugadores. */
  playerSpawns: z.tuple([pointSchema, pointSchema, pointSchema, pointSchema]),
});

export type Room = z.infer<typeof roomSchema>;
export type RoomPiece = z.infer<typeof pieceSchema>;
