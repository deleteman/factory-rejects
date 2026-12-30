import { z } from 'zod';
import { roomSchema } from './room-schema.ts';
import { TICKS_PER_SECOND } from '../simulation-constants.ts';

const pixels = z.number().positive();
const pixelsPerSecond = z.number().positive();
// Menos de un paso de simulación no existe.
const seconds = z.number().min(1 / TICKS_PER_SECOND);

// Son reglas del juego y no balance: el panel, los controles y la pantalla cuentan con estos lugares.
export const FIXED_SLOTS = 3;
export const WEAPON_SLOTS = 3;

/** En el orden en que se recorren al cambiar de arma. Se lleva una de cada uno, como mucho. */
export const CHASSIS_NAMES = ['pistol', 'smg', 'cannon'] as const;
export type ChassisName = (typeof CHASSIS_NAMES)[number];

/** Los slots fijos, que valen para todas las armas. `null` es uno vacío. */
export const slotsSchema = z.array(z.string().nullable()).length(FIXED_SLOTS);
/** Las piezas de un arma, en el orden en que se ejecutan. */
export const weaponPiecesSchema = z.array(z.string()).max(WEAPON_SLOTS);

/** Todo lo que lleva un jugador. `null` es un arma que no tiene. */
const loadoutSchema = z.strictObject({
  slots: slotsSchema,
  weapons: z
    .strictObject({
      pistol: weaponPiecesSchema.nullable(),
      smg: weaponPiecesSchema.nullable(),
      cannon: weaponPiecesSchema.nullable(),
    })
    .refine((weapons) => Object.values(weapons).some(Boolean), 'hace falta al menos un arma'),
});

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
  /** Cuánto aguanta trabado el que el grupo arrastra, antes de caer del cielo al lado de los demás. */
  stuckDelay: seconds,
  /** El caído vuelve solo: elige dónde con una marca, y cae del cielo. */
  comeback: z
    .strictObject({
      delay: seconds,
      /** Cuánto se suma por cada caída en la misma sala, hasta `most`. */
      perFall: seconds,
      most: seconds,
      /** Lo que tarda en caer quien se suma con la pelea empezada. */
      arrival: seconds,
      markSpeed: pixelsPerSecond,
      /** Lo último de la espera: ya está cayendo, y la marca no se mueve más. */
      dropDuration: seconds,
      /** Con qué parte de la vida vuelve. */
      healthShare: z.number().positive().max(1),
      /** Cuánto pasa sin recibir ningún daño, tampoco de los charcos. */
      protection: seconds,
      /** Lo que les hace a los enemigos que tiene cerca al caer. */
      impact: z.strictObject({ damage: z.number().positive(), radius: pixels }),
    })
    .refine(({ delay, most }) => delay <= most, 'el tope no puede ser menos que la espera')
    .refine(
      ({ delay, arrival, dropDuration }) => dropDuration < Math.min(delay, arrival),
      'la caída tiene que entrar en la espera',
    ),
  /** Provisorio, hasta que cada monstruo traiga la suya: con qué empieza cada uno. */
  startingBuild: loadoutSchema,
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
  /** Con cuántos viene cargada. */
  shots: z.int().positive(),
  // Más de un tiro por paso no existe.
  shotsPerSecond: z.number().positive().max(TICKS_PER_SECOND),
  /** Por cuánto multiplica el daño de todo lo que dispara. */
  damageFactor: z.number().positive(),
  /** De 0 a 1, qué parte de sus golpes a enemigos es crítica. */
  critChance: z.number().min(0).max(1),
  /** Del centro del cuerpo a donde aparece el tiro. */
  muzzleDistance: pixels,
});

/** Alcanza a todo lo que toca su círculo. A los jugadores los corre, sin dañarlos. */
const explosionNumbers = { damage: z.number().positive(), radius: pixels, push: pixels };

const projectileNumbers = {
  speed: pixelsPerSecond,
  damage: z.number().positive(),
  /** Lo que ocupa para pegarle a un enemigo. Contra la sala no cuenta: ahí choca su centro. */
  radius: z.number().nonnegative(),
};

/** Lo que un enemigo sigue perdiendo después del golpe: `damage` por segundo, en segundos enteros. */
export const corrosionSchema = z.strictObject({
  damage: z.number().positive(),
  duration: z.int().positive(),
});

/** Qué tiene que hacerle el proyectil a un enemigo para que salga lo que sigue en la cadena. */
export const triggerSchema = z.literal(['hit', 'kill']);

const pieceSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('projectile'),
    ...projectileNumbers,
    /** Sigue de largo después de pegarle a un enemigo. A cada uno le pega una vez por rebote. */
    pierces: z.literal(true).optional(),
    corrosion: corrosionSchema.optional(),
    /** Qué charco deja el enemigo al que mata. */
    puddle: z.string().optional(),
  }),
  z.strictObject({ type: z.literal('explosion'), ...explosionNumbers }),
  z
    .strictObject({
      type: z.literal('modifier'),
      bounces: z.int().positive().optional(),
      damageFactor: z.number().positive().optional(),
      sizeFactor: z.number().positive().optional(),
      /** Cuánto corre a los enemigos a los que les pega. */
      knockback: pixels.optional(),
      /** Dobla hacia los enemigos que tenga a esa distancia, hasta esos grados por segundo. */
      homing: z.strictObject({ range: pixels, turn: z.number().positive() }).optional(),
    })
    .refine((piece) => Object.keys(piece).length > 1, 'un modificador tiene que cambiar algo'),
  z.strictObject({ type: z.literal('multiplier'), copies: z.int().min(2) }),
  z.strictObject({ type: z.literal('trigger'), on: triggerSchema }),
]);

const chainSchema = z.strictObject({
  /** Cuántos grados abre un disparo de varios proyectiles, del primero al último. */
  fan: z.number().nonnegative().max(90),
  /** Cuántos grados se abre, hacia un lado al azar, lo que sale al pegar o al matar. */
  hitTurn: z.number().nonnegative().max(90),
  /** Por cuánto multiplica su daño un golpe crítico. */
  critFactor: z.number().min(1),
  /** Lo que sale cuando la cadena no tiene ningún proyectil. */
  weakNail: z.strictObject(projectileNumbers),
});

/** Todas las coberturas aguantan lo mismo. */
const coversSchema = z.strictObject({
  health: z.number().positive(),
  /** Los barriles rojos. `fuse` es cuánto arden desde que se rompen hasta que explotan. */
  explosive: z.strictObject({ ...explosionNumbers, fuse: seconds }),
});

const PUDDLE_SIZES = ['small', 'medium', 'large'] as const;
/** Más de lo que se dibuja sería injusto: el borde del PNG es irregular. */
const puddleSize = z.strictObject({ width: pixels, height: pixels });

/** Lo que deja en el piso quien muere por ácido o por lava. */
const puddlesSchema = z.strictObject({
  /** Cada cuánto muerde. El daño se escribe por segundo. */
  interval: seconds,
  /** Cuántos hay a la vez, como mucho. */
  limit: z.int().positive(),
  /** El óvalo que lastima. */
  sizes: z.strictObject({ small: puddleSize, medium: puddleSize, large: puddleSize }),
  kinds: z.record(
    z.string(),
    z.strictObject({
      duration: seconds,
      damage: z.strictObject({ enemies: z.number().positive(), players: z.number().positive() }),
      /** De 0 a 1, qué parte de la velocidad le saca a quien lo pisa. */
      slow: z.number().positive().max(1).optional(),
      /** Hace explotar los barriles rojos que toca. */
      lightsBarrels: z.literal(true).optional(),
    }),
  ),
});

/** Un tipo de enemigo: sus números, y qué comportamientos combina. El que falta, no lo tiene. */
const enemySchema = z.strictObject({
  health: z.number().positive(),
  /** Lo que ocupa en el piso. */
  bodyRadius: pixels,
  /** Lo que se ve de él, de los pies para arriba. Ahí le pegan los tiros y las pisadas. */
  body: z.strictObject({ width: pixels, height: pixels }),
  runSpeed: pixelsPerSecond,
  /** Cuánto lo corre una explosión. */
  blastPush: z.number().nonnegative(),
  /** El tamaño del charco que deja. */
  puddle: z.enum(PUDDLE_SIZES),
  /** De 0 a 1, cuántas veces suelta un arma al morir, además de las que caen cada tanto. */
  weaponDrop: z.number().min(0).max(1),
  /** De 0 a 1, cuántas veces suelta vida. */
  healthDrop: z.number().min(0).max(1),
  /** El brinco para subirse a algo, con su aviso. */
  hop: z.strictObject({ warning: seconds, duration: seconds, height: pixels }),
  /** Lastima al que toca. */
  touch: z.strictObject({ damage: z.number().positive() }).optional(),
  /** Dispara de lejos, y entre un tiro y otro se reubica. */
  gun: z
    .strictObject({
      /** De un tiro al otro, contando el aviso: mientras avisa se queda quieto. */
      interval: seconds,
      warning: seconds,
      /** Más cerca se aleja, y más lejos se acerca. */
      range: z.strictObject({ min: pixels, max: pixels }),
      /** Del centro del cuerpo a donde aparece la bala. */
      muzzleDistance: pixels,
      bullet: z.strictObject({
        speed: pixelsPerSecond,
        damage: z.number().positive(),
        radius: pixels,
        /** Cuánta altura de diferencia hace falta para que pase por debajo, o por encima. */
        clearance: pixels,
      }),
    })
    .refine(
      ({ interval, warning }) => warning < interval,
      'el aviso tiene que entrar en el intervalo',
    )
    .refine(({ range }) => range.min < range.max, 'range.min tiene que ser menor que range.max')
    .optional(),
  /** Frena el daño de los tiros y las explosiones que le llegan de adelante, pero no el empujón. */
  shield: z
    .strictObject({
      /** Cuántos grados cubre, repartidos a los dos lados de donde mira. */
      arc: z.number().positive().max(360),
      /** Cuántos grados por segundo gira, para que se lo pueda rodear. */
      turn: z.number().positive(),
    })
    .optional(),
  /** Avanza sobre las coberturas y rompe las que toca. */
  smashesCovers: z.literal(true).optional(),
  /** Tarda en caer: pegarle vuelve a llenar el tiempo de la Streak. */
  refillsStreak: z.literal(true).optional(),
  /** Rodea las prensas. Los demás las cruzan. */
  avoidsPresses: z.literal(true).optional(),
  /** Muere si le caen encima. */
  crushable: z.literal(true).optional(),
});

/** Cuántos vienen de un tipo. Suben de a poco y no terminan nunca. */
const waveKindSchema = z.strictObject({
  /** Desde qué oleada vienen. La primera es la 1. */
  from: z.int().positive(),
  /** Cuántos vienen en esa. */
  count: z.number().nonnegative(),
  /** Cuántos más en cada una de las siguientes. Con 0.5, uno más cada dos oleadas. */
  growth: z.number().nonnegative(),
  /** Hasta cuántos, con un jugador. En cero, no vienen. */
  most: z.int().nonnegative(),
});

const wavesSchema = z.strictObject({
  /** Con un jugador, la próxima entra cuando quedan estos enemigos, o menos. */
  enterWith: z.int().nonnegative(),
  delay: seconds,
  /** Entre cuántos puntos de aparición se reparte. Usa los más lejanos a los jugadores. */
  points: z.int().positive(),
  /** A cuánto del punto pueden salir, para cada lado. */
  spread: pixels,
  /** Qué parte más trae cada jugador después del primero. `enterWith` crece igual. */
  perPlayer: z.number().nonnegative(),
  kinds: z.record(z.string(), waveKindSchema),
});

/** De cada tantas armas, cuántas traen una, dos o tres piezas. */
const pieceChancesSchema = z
  .strictObject({
    one: z.number().nonnegative(),
    two: z.number().nonnegative(),
    three: z.number().nonnegative(),
  })
  .refine(({ one, two, three }) => one + two + three > 0, 'alguna cantidad tiene que poder salir');

/** Del más bajo al más alto. */
export const STREAK_LEVELS = ['x1', 'x2', 'x3'] as const;
export type StreakLevel = (typeof STREAK_LEVELS)[number];

const streakLevelSchema = z
  .strictObject({
    /** Desde cuántas bajas seguidas. */
    from: z.int().positive(),
    /** Cuánto hay para la próxima baja. */
    time: seconds,
    /** Con cuántas queda si se corta. */
    cutTo: z.int().nonnegative(),
    /** Las piezas que traen las armas que sueltan sus enemigos. */
    pieces: pieceChancesSchema,
  })
  .refine(({ from, cutTo }) => cutTo < from, 'cutTo tiene que ser menor que from');

const streakSchema = z.strictObject({
  /** Hasta cuánto después de pegarle a un enemigo cuenta la baja, si lo remata otro. */
  sharedWindow: seconds,
  levels: z
    .strictObject({ x1: streakLevelSchema, x2: streakLevelSchema, x3: streakLevelSchema })
    .refine(
      ({ x1, x2, x3 }) => x1.from < x2.from && x2.from < x3.from,
      'cada nivel tiene que empezar después del anterior',
    ),
});

/** Qué tan cerca hay que pasar para agarrar algo, por el piso y en altura. */
const pickupSchema = z.strictObject({ distance: pixels, height: pixels });

/** La vida que sueltan los enemigos. Cae igual que un arma. */
const healthDropsSchema = z.strictObject({
  heal: z.number().positive(),
  /** Cuánto queda en el piso antes de desaparecer. */
  duration: seconds,
  /** Lo que ocupa en el piso. */
  bodyRadius: pixels,
  pickup: pickupSchema,
});

/** Las armas que caen y se agarran. */
const floorWeaponsSchema = z.strictObject({
  /** Cada cuánto cae una por cada jugador en pie, como mucho. */
  interval: seconds,
  /** Cuántas hay a la vez, como mucho. */
  limit: z.int().positive(),
  /** Lo que ocupa en el piso. */
  bodyRadius: pixels,
  pickup: pickupSchema,
  /** Cómo cae todo lo que se agarra. Las velocidades van en píxeles por segundo, y `gravity`, en píxeles por segundo cada segundo. */
  fall: z.strictObject({
    /** Con cuánta velocidad salta para arriba. */
    launch: pixelsPerSecond,
    gravity: z.number().positive(),
    /** Qué parte de la velocidad conserva en cada rebote. */
    bounciness: z.number().nonnegative().max(0.9),
    /** Hasta cuánta velocidad lleva hacia los costados. */
    spread: z.number().nonnegative(),
  }),
  /** La Pistol que le cae al lado a quien se queda sin ninguna arma. */
  basic: z.strictObject({
    /** Cuánto tarda en tocar el piso. */
    delay: seconds,
    pieces: weaponPiecesSchema,
    shots: z.int().positive(),
    /** A cuánto del jugador cae, y desde qué altura. */
    distance: pixels,
    fallHeight: pixels,
  }),
});

const throwSchema = z.strictObject({
  /** Hasta dónde vuela, si no toca nada antes. */
  distance: pixels,
  duration: seconds,
  /** Cuánto se levanta en la mitad del vuelo. */
  arc: pixels,
  /** Lo que ocupa para tocar a un enemigo. */
  radius: pixels,
  /** Qué parte del daño que le quedaba suelta la explosión. */
  damageShare: z.number().positive(),
  /** En cuántas ejecuciones de la cadena se reparte con el arma llena. */
  executions: z.int().positive(),
  /** Cuánto tarda la pieza marcada en volver desde la explosión. */
  returnDuration: seconds,
});

/** Lo que tiene el escenario, y le hace lo mismo a los dos bandos. Dónde está cada uno se dibuja en Tiled. */
const hazardsSchema = z.strictObject({
  /** Mueve a los que la pisan. */
  belt: z.strictObject({ speed: pixelsPerSecond }),
  /** Aplasta lo que tiene abajo. */
  press: z
    .strictObject({
      /** De una caída a la otra, contando el aviso. */
      interval: seconds,
      warning: seconds,
      damage: z.strictObject({ enemies: z.number().positive(), players: z.number().positive() }),
    })
    .refine(
      ({ interval, warning }) => warning < interval,
      'el aviso tiene que entrar en el intervalo',
    ),
});

/** Qué archivo de `content/` llena cada parte del contenido, y con qué esquema se valida. */
export const contentFiles = {
  players: { file: 'jugadores.json', schema: playersSchema },
  chassis: {
    file: 'chasis.json',
    schema: z.strictObject({ pistol: chassisSchema, smg: chassisSchema, cannon: chassisSchema }),
  },
  pieces: { file: 'piezas.json', schema: z.record(z.string(), pieceSchema) },
  chain: { file: 'cadena.json', schema: chainSchema },
  covers: { file: 'coberturas.json', schema: coversSchema },
  enemies: {
    file: 'enemigos.json',
    schema: z.strictObject({ kinds: z.record(z.string(), enemySchema) }),
  },
  waves: { file: 'oleadas.json', schema: wavesSchema },
  puddles: { file: 'charcos.json', schema: puddlesSchema },
  streak: { file: 'streak.json', schema: streakSchema },
  floorWeapons: { file: 'armas-piso.json', schema: floorWeaponsSchema },
  healthDrops: { file: 'vida.json', schema: healthDropsSchema },
  throwing: { file: 'tirar.json', schema: throwSchema },
  hazards: { file: 'peligros.json', schema: hazardsSchema },
  room: { file: 'salas/sala-1.tmj', schema: roomSchema },
} as const;

export const contentSchema = z
  .object({
    players: contentFiles.players.schema,
    chassis: contentFiles.chassis.schema,
    pieces: contentFiles.pieces.schema,
    chain: contentFiles.chain.schema,
    covers: contentFiles.covers.schema,
    enemies: contentFiles.enemies.schema,
    waves: contentFiles.waves.schema,
    puddles: contentFiles.puddles.schema,
    streak: contentFiles.streak.schema,
    floorWeapons: contentFiles.floorWeapons.schema,
    healthDrops: contentFiles.healthDrops.schema,
    throwing: contentFiles.throwing.schema,
    hazards: contentFiles.hazards.schema,
    room: contentFiles.room.schema,
  })
  .superRefine(({ players, pieces, enemies, waves, puddles, floorWeapons }, context) => {
    for (const [name, piece] of Object.entries(pieces)) {
      const puddle = piece.type === 'projectile' ? piece.puddle : undefined;
      if (puddle === undefined || Object.hasOwn(puddles.kinds, puddle)) continue;
      const path = ['pieces', name, 'puddle'];
      context.addIssue({ code: 'custom', path, message: `no existe el charco ${puddle}` });
    }
    for (const kind of Object.keys(waves.kinds)) {
      if (Object.hasOwn(enemies.kinds, kind)) continue;
      const path = ['waves', 'kinds', kind];
      context.addIssue({ code: 'custom', path, message: `no existe el enemigo ${kind}` });
    }
    const { slots, weapons } = players.startingBuild;
    const lists = [
      { part: ['players', 'startingBuild', 'slots'], names: slots },
      ...CHASSIS_NAMES.map((name) => ({
        part: ['players', 'startingBuild', 'weapons', name],
        names: weapons[name] ?? [],
      })),
      { part: ['floorWeapons', 'basic', 'pieces'], names: floorWeapons.basic.pieces },
    ];
    for (const { part, names } of lists) {
      for (const [index, name] of names.entries()) {
        if (name === null || Object.hasOwn(pieces, name)) continue;
        const path = [...part, index];
        context.addIssue({ code: 'custom', path, message: `no existe la pieza ${name}` });
      }
    }
  });

export type GameContent = z.infer<typeof contentSchema>;
export type PlayerContent = GameContent['players'];
export type LoadoutContent = z.infer<typeof loadoutSchema>;
export type PieceContent = z.infer<typeof pieceSchema>;
export type ProjectilePiece = Extract<PieceContent, { type: 'projectile' }>;
export type ExplosionPiece = Extract<PieceContent, { type: 'explosion' }>;
export type CorrosionContent = z.infer<typeof corrosionSchema>;
export type Trigger = z.infer<typeof triggerSchema>;
export type PieceChances = z.infer<typeof pieceChancesSchema>;
export type EnemyContent = GameContent['enemies']['kinds'][string];
export type PuddleContent = GameContent['puddles']['kinds'][string];
export type PuddleSize = EnemyContent['puddle'];
export type GunContent = NonNullable<EnemyContent['gun']>;
