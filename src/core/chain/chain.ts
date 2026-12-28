import type {
  BuildContent,
  GameContent,
  PieceContent,
  ProjectilePiece,
  Trigger,
} from '../content/schemas';

/** Lo mismo que en los datos, pero nadie la modifica: una build nueva reemplaza a la anterior. */
export interface Build {
  slots: Readonly<BuildContent['slots']>;
  weapon: Readonly<BuildContent['weapon']>;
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
}

/** Un proyectil que hay que disparar, con todo ya aplicado. */
export interface PlannedProjectile extends Changes {
  /** El nombre de su pieza, o `WEAK_NAIL`. */
  piece: string;
  speed: number;
  damage: number;
  /** Si tiene alguno, lo que viene después en el plan no sale con él: sale cuando se cumple. */
  triggers: Trigger[];
}

type ChainContent = Pick<GameContent, 'pieces' | 'chain'>;

const UNCHANGED: Changes = { copies: 1, bounces: 0 };

function pieceOf(pieces: GameContent['pieces'], name: string): PieceContent {
  const piece = pieces[name];
  if (!piece) throw new Error(`No existe la pieza ${name}`);
  return piece;
}

export function projectileOf(pieces: GameContent['pieces'], name: string): ProjectilePiece {
  const piece = pieceOf(pieces, name);
  if (piece.type !== 'projectile') throw new Error(`La pieza ${name} no es un proyectil`);
  return piece;
}

/** Los rebotes se suman y las copias se multiplican: dos Double sacan cuatro. */
function combine(one: Changes, other: Changes): Changes {
  return { copies: one.copies * other.copies, bounces: one.bounces + other.bounces };
}

/** Qué se ejecuta en un disparo: primero los slots fijos y después las piezas del arma. */
export function planChain(
  { slots, weapon }: Build,
  { pieces, chain }: ChainContent,
): PlannedProjectile[] {
  const planned: PlannedProjectile[] = [];
  // Lo que espera al próximo proyectil.
  let waiting = UNCHANGED;
  let triggers: Trigger[] = [];
  for (const name of [...slots, ...weapon]) {
    if (name === null) continue;
    const piece = pieceOf(pieces, name);
    if (piece.type === 'projectile') {
      const { speed, damage } = piece;
      planned.push({ piece: name, speed, damage, ...waiting, triggers });
      waiting = UNCHANGED;
      triggers = [];
    } else if (piece.type === 'trigger') (planned.at(-1)?.triggers ?? triggers).push(piece.on);
    else waiting = combine(waiting, { ...UNCHANGED, ...changesOf(piece) });
  }
  // Sin otro proyectil después, lo que quedó esperando es para el último.
  const last = planned.pop() ?? { piece: WEAK_NAIL, ...chain.weakNail, ...UNCHANGED, triggers };
  planned.push({ ...last, ...combine(last, waiting) });
  // Un disparador sin nada para ejecutar repite su proyectil, sin modificadores ni disparadores.
  if (last.triggers.length > 0) planned.push({ ...last, ...UNCHANGED, triggers: [] });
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

function changesOf(
  piece: Extract<PieceContent, { type: 'modifier' | 'multiplier' }>,
): Partial<Changes> {
  return piece.type === 'multiplier' ? { copies: piece.copies } : { bounces: piece.bounces };
}
