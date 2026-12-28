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
  health: z.number().positive(),
  hit: z.strictObject({
    /** Después de un golpe, cuánto pasa sin poder recibir otro. */
    protection: seconds,
    /** Cuánto lo corre el golpe. */
    push: pixels,
    /** A las que están así de cerca las aleja `clearPush`: si no, quedaría encerrado. */
    clearRadius: pixels,
    clearPush: pixels,
  }),
  /** Provisorio: con todos caídos, cuánto falta para que la sala vuelva a empezar. */
  restartDelay: seconds,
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

const projectileNumbers = { speed: pixelsPerSecond, damage: z.number().positive() };

const pieceSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('projectile'), ...projectileNumbers }),
  z.strictObject({ type: z.literal('modifier'), bounces: z.int().positive() }),
  z.strictObject({ type: z.literal('multiplier'), copies: z.int().min(2) }),
]);

const chainSchema = z.strictObject({
  /** Lo que sale cuando la cadena no tiene ningún proyectil. */
  weakNail: z.strictObject(projectileNumbers),
});

/** Todas las coberturas aguantan lo mismo. */
const coversSchema = z.strictObject({ health: z.number().positive() });

const ratSchema = z.strictObject({
  health: z.number().positive(),
  /** Lo que saca al tocar a un jugador. */
  damage: z.number().positive(),
  runSpeed: pixelsPerSecond,
  /** Lo que ocupa en el piso. */
  bodyRadius: pixels,
  /** Lo que se ve de ella, de los pies para arriba. Ahí le pegan los tiros y las pisadas. */
  body: z.strictObject({ width: pixels, height: pixels }),
  /** El brinco para subirse a algo, con su aviso. */
  hop: z.strictObject({ warning: seconds, duration: seconds, height: pixels }),
});

/** Provisorio, hasta que la fase 4 traiga las oleadas: al morir todas, llega otro grupo. */
const groupsSchema = z.strictObject({
  /** En cero, no viene nadie. */
  size: z.int().nonnegative(),
  delay: seconds,
  /** A cuánto del punto de aparición pueden salir, para cada lado. */
  spread: pixels,
});

/** Qué archivo de `content/` llena cada parte del contenido, y con qué esquema se valida. */
export const contentFiles = {
  players: { file: 'jugadores.json', schema: playersSchema },
  chassis: { file: 'chasis.json', schema: z.strictObject({ pistol: chassisSchema }) },
  pieces: { file: 'piezas.json', schema: z.record(z.string(), pieceSchema) },
  chain: { file: 'cadena.json', schema: chainSchema },
  covers: { file: 'coberturas.json', schema: coversSchema },
  enemies: {
    file: 'enemigos.json',
    schema: z.strictObject({ rat: ratSchema, groups: groupsSchema }),
  },
  room: { file: 'salas/sala-1.tmj', schema: roomSchema },
} as const;

export const contentSchema = z.object({
  players: contentFiles.players.schema,
  chassis: contentFiles.chassis.schema,
  pieces: contentFiles.pieces.schema,
  chain: contentFiles.chain.schema,
  covers: contentFiles.covers.schema,
  enemies: contentFiles.enemies.schema,
  room: contentFiles.room.schema,
});

export type GameContent = z.infer<typeof contentSchema>;
export type PlayerContent = GameContent['players'];
export type PieceContent = z.infer<typeof pieceSchema>;
export type ProjectilePiece = Extract<PieceContent, { type: 'projectile' }>;
export type RatContent = GameContent['enemies']['rat'];
