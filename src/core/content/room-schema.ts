import { z } from 'zod';

const pixels = z.number().positive();
const pointSchema = z.strictObject({ x: z.number(), y: z.number() });
const rectSchema = z.strictObject({ ...pointSchema.shape, width: pixels, height: pixels });
/** Por filas, el número de cada baldosa en `floor.sprites`, o `null` si no hay. */
const cellsSchema = z.array(z.int().nonnegative().nullable());

/** Una pieza de la sala. `x` e `y` son el punto donde apoya: el medio de su borde de abajo. */
const pieceSchema = z.strictObject({
  sprite: z.string(),
  ...pointSchema.shape,
  /** El pedazo de piso que ocupa, en la sala. Sin esto, se le pasa por encima. */
  footprint: rectSchema.optional(),
  /** A qué altura queda quien se le sube. Sin esto, no se puede subir. */
  top: pixels.optional(),
  /** Si su sombra es ovalada. No cambia cómo choca. */
  round: z.literal(true).optional(),
  /** Si explota al romperse. */
  explosive: z.literal(true).optional(),
  /** A qué altura apoya. Sin esto, en el piso. */
  base: pixels.optional(),
});

/** Una cinta o una prensa. `area` es el pedazo de piso donde actúa. */
const hazardSchema = z.strictObject({ type: z.enum(['belt', 'press']), area: rectSchema });

/** El formato propio de sala: el juego nunca lee archivos de Tiled. */
export const roomSchema = z.strictObject({
  width: pixels,
  height: pixels,
  floor: z.strictObject({
    cellWidth: pixels,
    cellHeight: pixels,
    columns: z.int().positive(),
    sprites: z.array(z.string()),
    cells: cellsSchema,
  }),
  platforms: z.strictObject({
    height: pixels,
    /** La parte de arriba, en el lugar de la pantalla donde se ve. */
    cells: cellsSchema,
    /** El piso que ocupan: queda más abajo que lo que se ve, justo lo que miden de alto. */
    areas: z.array(rectSchema),
  }),
  walls: z.array(pieceSchema),
  covers: z.array(pieceSchema),
  decorations: z.array(pieceSchema),
  hazards: z.array(hazardSchema),
  /** Dónde aparece cada uno de los cuatro jugadores. */
  playerSpawns: z.tuple([pointSchema, pointSchema, pointSchema, pointSchema]),
  /** Alrededor de dónde puede aparecer un grupo de enemigos. */
  enemySpawns: z.array(pointSchema).min(1),
});

export type Room = z.infer<typeof roomSchema>;
export type RoomHazard = z.infer<typeof hazardSchema>;
export type RoomPiece = z.infer<typeof pieceSchema>;
