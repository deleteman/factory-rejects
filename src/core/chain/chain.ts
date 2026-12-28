import type {
  BuildContent,
  ExplosionPiece,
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

/** Un proyectil o una explosión que hay que sacar, con todo ya aplicado. */
export type PlannedProjectile = (ProjectilePiece | ExplosionPiece) &
  Changes & {
    /** El nombre de su pieza, o `WEAK_NAIL`. */
    piece: string;
    /** Si tiene alguno, lo que viene después en el plan no sale con él: sale cuando se cumple. */
    triggers: Trigger[];
  };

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

/** Si es algo que sale, y no algo que cambia o encadena lo que sale. */
function isExecuted(piece: PieceContent): piece is ProjectilePiece | ExplosionPiece {
  return piece.type === 'projectile' || piece.type === 'explosion';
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
  const pieceList = [...slots, ...weapon].flatMap((name) =>
    name === null ? [] : [{ name, piece: pieceOf(pieces, name) }],
  );
  // Sin ningún proyectil, el clavo débil cuenta como si estuviera al principio.
  const planned: PlannedProjectile[] = pieceList.some(({ piece }) => isExecuted(piece))
    ? []
    : [{ type: 'projectile', piece: WEAK_NAIL, ...chain.weakNail, ...UNCHANGED, triggers: [] }];
  // Lo que espera al próximo proyectil. Si no llega ninguno, lo que vino después de un disparador es
  // para lo que sale al cumplirse, y lo demás es para el último.
  let waiting = UNCHANGED;
  let waitingAfterTrigger = UNCHANGED;
  let triggers: Trigger[] = [];
  for (const { name, piece } of pieceList) {
    const last = planned.at(-1);
    if (isExecuted(piece)) {
      const changes = combine(waiting, waitingAfterTrigger);
      planned.push({ ...piece, piece: name, ...changes, triggers });
      waiting = waitingAfterTrigger = UNCHANGED;
      triggers = [];
    } else if (piece.type === 'trigger') (last?.triggers ?? triggers).push(piece.on);
    else {
      const changes = { ...UNCHANGED, ...changesOf(piece) };
      if (last?.triggers.length) waitingAfterTrigger = combine(waitingAfterTrigger, changes);
      else waiting = combine(waiting, changes);
    }
  }
  return planned.flatMap((projectile, index) => {
    if (index < planned.length - 1) return projectile;
    const last = { ...projectile, ...combine(projectile, waiting) };
    // Un disparador sin otro proyectil para ejecutar repite el suyo, sin los modificadores que tenía.
    return last.triggers.length > 0
      ? [last, { ...projectile, ...waitingAfterTrigger, triggers: [] }]
      : last;
  });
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
