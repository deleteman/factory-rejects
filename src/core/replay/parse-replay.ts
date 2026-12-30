import { z } from 'zod';
import {
  CHASSIS_NAMES,
  contentSchema,
  corrosionSchema,
  FIXED_SLOTS,
  slotsSchema,
  triggerSchema,
  WEAPON_SLOTS,
  weaponPiecesSchema,
} from '../content/schemas';
import { spanishErrors } from '../content/spanish-errors';
import { REPLAY_VERSION, type Replay } from './replay';

const vectorSchema = z.strictObject({ x: z.number(), y: z.number() });
const playerIdSchema = z.literal([0, 1, 2, 3]);

const commandSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal(['join', 'leave']), playerId: playerIdSchema }),
  z.strictObject({
    type: z.literal('control'),
    playerId: playerIdSchema,
    move: vectorSchema,
    aim: vectorSchema,
    jump: z.boolean(),
    shoot: z.boolean(),
    swap: z.literal([...CHASSIS_NAMES, 'next', 'previous']).nullable(),
    throw: z.boolean(),
    replace: z.boolean(),
    mark: z.boolean(),
  }),
]);

const ticksSchema = z.int().nonnegative();
const groundedSchema = z.strictObject({ type: z.literal('grounded') });
const airSchema = z.strictObject({
  type: z.literal(['airborne', 'falling']),
  ticks: ticksSchema,
  from: z.number(),
});
const motionSchema = z.discriminatedUnion('type', [
  groundedSchema,
  airSchema,
  z.strictObject({ type: z.literal('landing'), ticks: ticksSchema }),
]);

const enemySchema = z.strictObject({
  id: z.int().nonnegative(),
  kind: z.string(),
  position: vectorSchema,
  height: z.number(),
  motion: z.discriminatedUnion('type', [
    groundedSchema,
    airSchema,
    z.strictObject({ type: z.literal('warning'), ticks: ticksSchema }),
  ]),
  facing: vectorSchema,
  health: z.number(),
  push: vectorSchema,
  corrosion: z
    .strictObject({
      damage: z.number(),
      bitesLeft: z.int().positive(),
      nextBite: ticksSchema,
      source: z.strictObject({
        shot: z.int().nonnegative(),
        step: z.int().nonnegative(),
        height: z.number(),
        overCovers: z.boolean(),
        overPlatforms: z.boolean(),
        facing: vectorSchema,
      }),
    })
    .nullable(),
  gun: z
    .strictObject({
      cooldown: ticksSchema,
      aiming: ticksSchema.nullable(),
      side: z.literal([-1, 1]),
    })
    .nullable(),
  hitBy: z.array(z.strictObject({ playerId: playerIdSchema, at: ticksSchema })),
});

const plannedFields = {
  piece: z.string(),
  damage: z.number(),
  copies: z.int().positive(),
  bounces: z.int().nonnegative(),
  damageFactor: z.number(),
  sizeFactor: z.number(),
  knockback: z.number(),
  homingRange: z.number(),
  homingTurn: z.number(),
  triggers: z.array(triggerSchema),
};
const plannedSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('projectile'),
    speed: z.number(),
    radius: z.number(),
    pierces: z.literal(true).optional(),
    corrosion: corrosionSchema.optional(),
    puddle: z.string().optional(),
    ...plannedFields,
  }),
  z.strictObject({
    type: z.literal('explosion'),
    radius: z.number(),
    push: z.number(),
    ...plannedFields,
  }),
]);

/** El lugar de una pieza, o `null` si no hay ninguna marcada. */
const placeSchema = z
  .int()
  .nonnegative()
  .max(WEAPON_SLOTS - 1)
  .nullable();
const weaponSchema = z
  .strictObject({
    pieces: weaponPiecesSchema,
    shots: z.int().nonnegative(),
    cooldown: ticksSchema,
    marked: placeSchema,
  })
  .nullable();

const droppedFields = {
  position: vectorSchema,
  height: z.number(),
  velocity: vectorSchema,
  rise: z.number(),
  landed: z.boolean(),
};

const playerSchema = z.strictObject({
  id: playerIdSchema,
  position: vectorSchema,
  height: z.number(),
  motion: motionSchema,
  facing: vectorSchema,
  health: z.number(),
  safeTicks: ticksSchema,
  guardTicks: ticksSchema,
  falls: z.int().nonnegative(),
  comeback: z
    .strictObject({ left: ticksSchema, mark: vectorSchema, arriving: z.number().nullable() })
    .nullable(),
  stuckTicks: ticksSchema,
  push: vectorSchema,
  slots: slotsSchema,
  nextSlot: z
    .int()
    .nonnegative()
    .max(FIXED_SLOTS - 1),
  weapons: z.strictObject({ pistol: weaponSchema, smg: weaponSchema, cannon: weaponSchema }),
  active: z.literal(CHASSIS_NAMES),
  unarmedTicks: ticksSchema,
  streak: z.strictObject({ kills: z.int().nonnegative(), left: ticksSchema }),
});

const stateSchema = z.strictObject({
  tick: ticksSchema,
  random: z.strictObject({ value: z.int() }),
  players: z.array(playerSchema),
  away: z.array(playerSchema),
  bullets: z.array(
    z.strictObject({
      position: vectorSchema,
      height: z.number(),
      velocity: vectorSchema,
      overCovers: z.boolean(),
      overPlatforms: z.boolean(),
      damage: z.number(),
      radius: z.number(),
      knockback: z.number(),
      pierces: z.boolean(),
      corrosion: corrosionSchema.nullable(),
      hits: z.array(z.int().nonnegative()),
      hasHit: z.boolean(),
      homingRange: z.number(),
      homingTurn: z.number(),
      bounces: z.int().nonnegative(),
      shot: z.int().nonnegative(),
      step: z.int().nonnegative(),
      leaving: z.int().nonnegative().nullable(),
    }),
  ),
  shots: z.strictObject({
    active: z.array(
      z.strictObject({
        id: z.int().nonnegative(),
        playerId: playerIdSchema,
        critChance: z.number(),
        ignoresShields: z.boolean(),
        plan: z.array(plannedSchema),
        executionsLeft: z.int().nonnegative(),
      }),
    ),
    nextId: z.int().nonnegative(),
  }),
  covers: z.array(
    z.strictObject({
      index: z.int().nonnegative(),
      health: z.number(),
      fuse: ticksSchema.nullable(),
      litBy: playerIdSchema.nullable(),
    }),
  ),
  enemies: z.strictObject({
    alive: z.array(enemySchema),
    nextId: z.int().nonnegative(),
    wave: z.int().nonnegative(),
    waitedTicks: ticksSchema,
  }),
  enemyBullets: z.array(
    z.strictObject({
      position: vectorSchema,
      velocity: vectorSchema,
      height: z.number(),
      from: z.number(),
      to: z.number(),
      reach: z.number(),
      flown: z.number(),
      muzzleDistance: z.number(),
      overCovers: z.boolean(),
      overPlatforms: z.boolean(),
      damage: z.number(),
      radius: z.number(),
      clearance: z.number(),
    }),
  ),
  puddles: z.strictObject({
    active: z.array(
      z.strictObject({
        id: z.int().nonnegative(),
        kind: z.string(),
        size: z.enum(['small', 'medium', 'large']),
        position: vectorSchema,
        height: z.number(),
        ticks: ticksSchema,
        by: playerIdSchema.nullable(),
      }),
    ),
    nextId: z.int().nonnegative(),
  }),
  floorWeapons: z.strictObject({
    lying: z.array(
      z.strictObject({
        id: z.int().nonnegative(),
        chassis: z.literal(CHASSIS_NAMES),
        pieces: weaponPiecesSchema,
        shots: z.int().nonnegative(),
        ...droppedFields,
        basicOf: playerIdSchema.nullable(),
      }),
    ),
    nextId: z.int().nonnegative(),
    waitedTicks: ticksSchema,
  }),
  healthDrops: z.strictObject({
    lying: z.array(
      z.strictObject({ id: z.int().nonnegative(), ...droppedFields, ticks: ticksSchema }),
    ),
    nextId: z.int().nonnegative(),
  }),
  thrown: z.array(
    z.strictObject({
      playerId: playerIdSchema,
      chassis: z.literal(CHASSIS_NAMES),
      pieces: weaponPiecesSchema,
      slots: slotsSchema,
      shots: z.int().nonnegative(),
      marked: placeSchema,
      position: vectorSchema,
      height: z.number(),
      facing: vectorSchema,
      ticks: ticksSchema,
      from: z.number(),
      to: z.number(),
    }),
  ),
  keptPieces: z.array(
    z.strictObject({
      playerId: playerIdSchema,
      piece: z.string(),
      from: vectorSchema,
      height: z.number(),
      ticks: ticksSchema,
    }),
  ),
  allDownTicks: ticksSchema,
});

const replaySchema = z
  .strictObject({
    version: z.literal(REPLAY_VERSION),
    seed: z.int(),
    start: stateSchema.optional(),
    content: contentSchema,
    runs: z.array(z.strictObject({ ticks: z.int().positive(), commands: z.array(commandSchema) })),
    checksums: z.array(z.int()),
  })
  .refine(
    ({ runs, checksums }) => runs.reduce((sum, run) => sum + run.ticks, 0) === checksums.length,
    { path: ['checksums'], error: 'no hay uno por paso: la partida está cortada' },
  );

/** Valida una partida leída de un archivo. */
export function parseReplay(data: unknown): Replay {
  const result = replaySchema.safeParse(data, { error: spanishErrors });
  // Se devuelve lo que llegó y no `result.data`, que trae los campos en el orden del esquema: el
  // resumen de cada paso depende de ese orden, y una partida en curso se separaría en el primero.
  if (result.success) return data as Replay;
  const errors = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Partida grabada inválida:\n${errors.join('\n')}`);
}
