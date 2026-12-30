import type { GameContent } from '../../content/schemas';
import { secondsToTicks } from '../../simulation-constants';
import type { SimulationEvent } from '../events';
import type { PlayerState, SimulationState, ThrownWeaponState } from '../simulation-state';
import { activeWeapon } from './weapons';

/** Recorre ninguna, la primera, la segunda, la tercera y ninguna, en el arma que tiene en la mano. */
export function markNext(player: PlayerState): void {
  const weapon = activeWeapon(player);
  if (!weapon) return;
  const next = weapon.marked === null ? 0 : weapon.marked + 1;
  weapon.marked = next < weapon.pieces.length ? next : null;
}

/** Si el arma que explotó tenía una pieza marcada, sale volando hacia quien la tiró. */
export function releaseMarked(
  { keptPieces }: SimulationState,
  { weapon, height }: { weapon: ThrownWeaponState; height: number },
): void {
  const { marked, pieces, playerId, position } = weapon;
  const piece = marked === null ? undefined : pieces[marked];
  if (piece === undefined) return;
  keptPieces.push({ playerId, piece, from: { ...position }, height, ticks: 0 });
}

/** Las piezas en camino se acercan un paso, y las que llegan entran en los slots fijos. */
export function advanceKeptPieces(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  const total = secondsToTicks(content.throwing.returnDuration);
  for (const kept of state.keptPieces) kept.ticks++;
  const arrived = state.keptPieces.filter(({ ticks }) => ticks >= total);
  state.keptPieces = state.keptPieces.filter(({ ticks }) => ticks < total);
  for (const { playerId, piece } of arrived) {
    const player = state.players.find(({ id }) => id === playerId);
    if (player) events.push({ type: 'pieceEaten', playerId, piece, ...eat(player, piece) });
    // El que se fue la encuentra puesta si vuelve.
    const away = state.away.find(({ id }) => id === playerId);
    if (away) eat(away, piece);
  }
  return events;
}

/** Dónde entra la próxima pieza: en el primer slot vacío y, si no hay, en el próximo. */
export function slotToFill({ slots, nextSlot }: Pick<PlayerState, 'slots' | 'nextSlot'>): number {
  const empty = slots.indexOf(null);
  return empty >= 0 ? empty : nextSlot;
}

/** Si reemplaza a otra, la marca avanza: 1, 2, 3 y vuelve a 1. */
function eat(player: PlayerState, piece: string): { slot: number; lost: string | null } {
  const slot = slotToFill(player);
  const lost = player.slots[slot] ?? null;
  player.slots[slot] = piece;
  if (lost !== null) player.nextSlot = (slot + 1) % player.slots.length;
  return { slot, lost };
}
