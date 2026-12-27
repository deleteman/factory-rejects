import { z } from 'zod';
import { roomSchema } from './room-schema.ts';
import { TICKS_PER_SECOND } from '../simulation-constants.ts';

const pixels = z.number().positive();
const pixelsPerSecond = z.number().positive();
// Menos de un paso de simulación no existe.
const seconds = z.number().min(1 / TICKS_PER_SECOND);

// strictObject: un campo mal escrito es un error, no un dato que se ignora en silencio.
const playersSchema = z.strictObject({
  runSpeed: pixelsPerSecond,
  bodyRadius: pixels,
  /** A cuánto de los pies sostiene el arma. De ahí salen los tiros. */
  handHeight: pixels,
  jump: z.strictObject({
    airSpeed: pixelsPerSecond,
    duration: seconds,
    height: pixels,
    /** Al aterrizar va más lento y no puede saltar. */
    landingSpeed: pixelsPerSecond,
    landingDuration: seconds,
  }),
});

const chassisSchema = z.strictObject({
  // Más de un tiro por paso no existe.
  shotsPerSecond: z.number().positive().max(TICKS_PER_SECOND),
  /** Del centro del cuerpo a donde aparece el tiro. */
  muzzleDistance: pixels,
});

const projectileSchema = z.strictObject({
  speed: pixelsPerSecond,
  damage: z.number().positive(),
});

/** Todas las coberturas aguantan lo mismo. */
const coversSchema = z.strictObject({ health: z.number().positive() });

/** Qué archivo de `content/` llena cada parte del contenido, y con qué esquema se valida. */
export const contentFiles = {
  players: { file: 'jugadores.json', schema: playersSchema },
  chassis: { file: 'chasis.json', schema: z.strictObject({ pistol: chassisSchema }) },
  pieces: { file: 'piezas.json', schema: z.strictObject({ nail: projectileSchema }) },
  covers: { file: 'coberturas.json', schema: coversSchema },
  room: { file: 'salas/sala-1.tmj', schema: roomSchema },
} as const;

export const contentSchema = z.object({
  players: contentFiles.players.schema,
  chassis: contentFiles.chassis.schema,
  pieces: contentFiles.pieces.schema,
  covers: contentFiles.covers.schema,
  room: contentFiles.room.schema,
});

export type GameContent = z.infer<typeof contentSchema>;
export type PlayerContent = GameContent['players'];
