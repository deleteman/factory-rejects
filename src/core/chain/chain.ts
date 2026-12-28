import type { GameContent, PieceContent, ProjectilePiece } from '../content/schemas';

/** Las piezas que dispara un jugador, en el orden en que se ejecutan. */
export interface Build {
  /** Los slots fijos, que valen para todas las armas. `null` es uno vacío. */
  slots: readonly (string | null)[];
  /** Las piezas del arma. */
  weapon: readonly string[];
}

/** Lo que sale cuando la cadena no tiene ningún proyectil. No es una pieza: nadie lo puede llevar. */
export const WEAK_NAIL = 'weakNail';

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
  for (const name of [...slots, ...weapon]) {
    if (name === null) continue;
    const piece = pieceOf(pieces, name);
    if (piece.type === 'projectile') {
      const { speed, damage } = piece;
      planned.push({ piece: name, speed, damage, ...waiting });
      waiting = UNCHANGED;
    } else waiting = combine(waiting, { ...UNCHANGED, ...changesOf(piece) });
  }
  // Sin otro proyectil después, lo que quedó esperando es para el último.
  const last = planned.pop() ?? { piece: WEAK_NAIL, ...chain.weakNail, ...UNCHANGED };
  return [...planned, { ...last, ...combine(last, waiting) }];
}

function changesOf(piece: Exclude<PieceContent, ProjectilePiece>): Partial<Changes> {
  return piece.type === 'multiplier' ? { copies: piece.copies } : { bounces: piece.bounces };
}
