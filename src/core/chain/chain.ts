import type {
  ExplosionPiece,
  GameContent,
  PieceContent,
  ProjectilePiece,
  Trigger,
} from '../content/schemas';

/** Las piezas de un disparo, en el orden en que se ejecutan. */
export interface Build {
  /** Los slots fijos. `null` es uno vacío. */
  slots: readonly (string | null)[];
  /** Las del arma. */
  weapon: readonly string[];
}

/** Lo que sale cuando la cadena no tiene ningún proyectil. No es una pieza: nadie lo puede llevar. */
export const WEAK_NAIL = 'weakNail';

/** Un límite técnico del GDD: que los combos rotos no congelen el juego. */
export const MAX_EXECUTIONS = 64;

/** Lo que cambian los modificadores y los multiplicadores. */
interface Changes {
  /** Cuántos salen a la vez. */
  copies: number;
  bounces: number;
  damageFactor: number;
  sizeFactor: number;
  /** Cuántos píxeles corre a los enemigos a los que les pega. */
  knockback: number;
  /** A cuántos píxeles busca enemigos para doblar hacia ellos. En cero, no busca. */
  homingRange: number;
  /** Cuántos grados por segundo puede doblar. */
  homingTurn: number;
}

/** Un proyectil o una explosión que hay que sacar: los números de su pieza, y lo que se los cambia. */
export type PlannedProjectile = (ProjectilePiece | ExplosionPiece) &
  Changes & {
    /** El nombre de su pieza, o `WEAK_NAIL`. */
    piece: string;
    /** Si tiene alguno, lo que viene después en el plan no sale con él: sale cuando se cumple. */
    triggers: Trigger[];
  };

type ChainContent = Pick<GameContent, 'pieces' | 'chain'>;

const UNCHANGED: Changes = {
  copies: 1,
  bounces: 0,
  damageFactor: 1,
  sizeFactor: 1,
  knockback: 0,
  homingRange: 0,
  homingTurn: 0,
};

function pieceOf(pieces: GameContent['pieces'], name: string): PieceContent {
  const piece = pieces[name];
  if (!piece) throw new Error(`No existe la pieza ${name}`);
  return piece;
}

/** Si es algo que sale, y no algo que cambia o encadena lo que sale. */
export function isExecuted(piece: PieceContent): piece is ProjectilePiece | ExplosionPiece {
  return piece.type === 'projectile' || piece.type === 'explosion';
}

/** Lo que cambia una pieza. */
function changesOf(piece: Extract<PieceContent, { type: 'modifier' | 'multiplier' }>): Changes {
  if (piece.type === 'multiplier') return { ...UNCHANGED, copies: piece.copies };
  const { bounces = 0, damageFactor = 1, sizeFactor = 1, knockback = 0, homing } = piece;
  const { range: homingRange = 0, turn: homingTurn = 0 } = homing ?? {};
  return { copies: 1, bounces, damageFactor, sizeFactor, knockback, homingRange, homingTurn };
}

/**
 * Las copias, el daño y el tamaño se multiplican: dos Double sacan cuatro. Lo demás se suma, salvo la
 * distancia de búsqueda: dos Magnet doblan más, pero no ven más lejos.
 */
function combine(one: Changes, other: Changes): Changes {
  return {
    copies: one.copies * other.copies,
    bounces: one.bounces + other.bounces,
    damageFactor: one.damageFactor * other.damageFactor,
    sizeFactor: one.sizeFactor * other.sizeFactor,
    knockback: one.knockback + other.knockback,
    homingRange: Math.max(one.homingRange, other.homingRange),
    homingTurn: one.homingTurn + other.homingTurn,
  };
}

/** Lo que solo le sirve a algo que vuela: a una explosión no le hace nada. */
function flightOnly({ bounces, homingRange, homingTurn }: Changes): Changes {
  return { ...UNCHANGED, bounces, homingRange, homingTurn };
}

function withoutFlight(changes: Changes): Changes {
  return { ...changes, bounces: 0, homingRange: 0, homingTurn: 0 };
}

/** De esos cambios, los que le sirven a lo que sale. */
function changesFor({ type }: ProjectilePiece | ExplosionPiece, changes: Changes): Changes {
  return type === 'projectile' ? changes : withoutFlight(changes);
}

/** Los que siguen esperando después de que sale: lo del vuelo, si no vuela. */
function leftBy({ type }: ProjectilePiece | ExplosionPiece, changes: Changes): Changes {
  return type === 'projectile' ? UNCHANGED : flightOnly(changes);
}

/** Qué se ejecuta en un disparo: primero los slots fijos y después las piezas del arma. */
export function planChain(
  { slots, weapon }: Build,
  { pieces, chain }: ChainContent,
): PlannedProjectile[] {
  const pieceList = [...slots, ...weapon].flatMap((name) =>
    name === null ? [] : [{ name, piece: pieceOf(pieces, name) }],
  );
  // Sin ningún proyectil, el clavo débil cuenta como si estuviera al principio.
  const planned: PlannedProjectile[] = pieceList.some(({ piece }) => isExecuted(piece))
    ? []
    : [{ type: 'projectile', piece: WEAK_NAIL, ...chain.weakNail, ...UNCHANGED, triggers: [] }];
  // Lo que espera al próximo proyectil.
  let waiting = UNCHANGED;
  let triggers: Trigger[] = [];
  /** Lo que quedó es para el último que vuela, aunque haya que cruzar un disparador. Si no hay, espera. */
  const giveToLastFlying = () => {
    const flying = planned.findLast(({ type }) => type === 'projectile');
    if (!flying) return;
    Object.assign(flying, combine(flying, waiting));
    waiting = UNCHANGED;
  };
  /** Lo que esperaba es para el último, porque no llegó otro. */
  const giveToLast = (last: PlannedProjectile) => {
    Object.assign(last, combine(last, changesFor(last, waiting)));
    waiting = leftBy(last, waiting);
    giveToLastFlying();
  };
  for (const { name, piece } of pieceList) {
    const last = planned.at(-1);
    if (isExecuted(piece)) {
      // Una explosión no vuela: lo del vuelo sigue esperando a otro.
      planned.push({ ...piece, piece: name, ...changesFor(piece, waiting), triggers });
      waiting = leftBy(piece, waiting);
      triggers = [];
    } else if (piece.type !== 'trigger') {
      waiting = combine(waiting, changesOf(piece));
    } else if (last) {
      // Lo de antes del disparador es del tiro, y lo de después es de lo que sale.
      if (last.triggers.length === 0) giveToLast(last);
      last.triggers.push(piece.on);
    } else triggers.push(piece.on);
  }
  const last = planned.at(-1);
  if (last?.triggers.length) {
    // Un disparador sin otro proyectil para ejecutar repite el suyo, con lo que vino después.
    planned.push({ ...last, ...changesFor(last, waiting), triggers: [] });
    waiting = leftBy(last, waiting);
    giveToLastFlying();
  } else if (last) giveToLast(last);
  return planned;
}

/**
 * Qué pasos del plan salen juntos desde `first`, repetidos por cada copia: hasta el primero que tiene
 * un disparador, incluido. Nunca más que `limit`.
 */
export function executionsFrom(
  plan: readonly PlannedProjectile[],
  first: number,
  limit: number,
): number[] {
  const steps: number[] = [];
  for (const [step, { copies, triggers }] of plan.entries()) {
    if (step < first) continue;
    const count = Math.min(copies, limit - steps.length);
    for (let copy = 0; copy < count; copy++) steps.push(step);
    if (triggers.length > 0) break;
  }
  return steps;
}
