import type { Room } from '../content/room-schema';
import type { SimulationEvent } from './events';
import type { SimulationState } from './simulation-state';

export function isBroken({ covers }: SimulationState, cover: number): boolean {
  return covers.some(({ index, health }) => index === cover && health <= 0);
}

/** La sala como está ahora: sin las coberturas que ya se rompieron. */
export function standingRoom(state: SimulationState, room: Room): Room {
  if (!state.covers.some(({ health }) => health <= 0)) return room;
  return { ...room, covers: room.covers.filter((_cover, index) => !isBroken(state, index)) };
}

/** Le saca vida a una cobertura y dice si se rompió. */
export function damageCover(
  state: SimulationState,
  index: number,
  { damage, fullHealth }: { damage: number; fullHealth: number },
): SimulationEvent {
  let cover = state.covers.find((candidate) => candidate.index === index);
  if (!cover) {
    cover = { index, health: fullHealth };
    state.covers.push(cover);
  }
  cover.health -= damage;
  return { type: cover.health > 0 ? 'coverHit' : 'coverBroken', cover: index };
}
