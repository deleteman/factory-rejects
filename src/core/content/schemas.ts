import { z } from 'zod';

const pixels = z.number().positive();
const pixelsPerSecond = z.number().positive();

// strictObject: un campo mal escrito es un error, no un dato que se ignora en silencio.
const playersSchema = z.strictObject({
  runSpeed: pixelsPerSecond,
  bodyRadius: pixels,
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
