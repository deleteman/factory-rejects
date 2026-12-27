import { z } from 'zod';
import { TICKS_PER_SECOND } from '../simulation-constants.ts';

const pixels = z.number().positive();
const pixelsPerSecond = z.number().positive();
// Menos de un paso de simulación no existe.
const seconds = z.number().min(1 / TICKS_PER_SECOND);

// strictObject: un campo mal escrito es un error, no un dato que se ignora en silencio.
const playersSchema = z.strictObject({
  runSpeed: pixelsPerSecond,
  bodyRadius: pixels,
  jump: z.strictObject({
    airSpeed: pixelsPerSecond,
    duration: seconds,
    height: pixels,
    /** Al aterrizar va más lento y no puede saltar. */
    landingSpeed: pixelsPerSecond,
    landingDuration: seconds,
  }),
});

const roomSizeSchema = z.strictObject({
  width: pixels,
  height: pixels,
});

/** Qué archivo de `content/` llena cada parte del contenido, y con qué esquema se valida. */
export const contentFiles = {
  players: { file: 'jugadores.json', schema: playersSchema },
  testRoom: { file: 'sala-de-prueba.json', schema: roomSizeSchema },
} as const;

export const contentSchema = z.object({
  players: contentFiles.players.schema,
  testRoom: contentFiles.testRoom.schema,
});

export type GameContent = z.infer<typeof contentSchema>;
export type PlayerContent = GameContent['players'];
