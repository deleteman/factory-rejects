import type { Room } from '../content/room-schema';
import type { GameContent } from '../content/schemas';
import { secondsToTicks } from '../simulation-constants';
import type { PlayerId } from './commands';
import type { SimulationEvent } from './events';
import type { SimulationState } from './simulation-state';

/** Un barril que arde sigue en su lugar hasta que explota. */
export function isBroken({ covers }: SimulationState, cover: number): boolean {
  return covers.some(({ index, health, fuse }) => index === cover && health <= 0 && fuse === null);
}

/** La sala como está ahora: sin las coberturas que ya se rompieron. */
export function standingRoom(state: SimulationState, room: Room): Room {
  if (!state.covers.some(({ index }) => isBroken(state, index))) return room;
  return { ...room, covers: room.covers.filter((_cover, index) => !isBroken(state, index)) };
}

/** Le saca vida a una cobertura y dice si se rompió. Si es un barril rojo, se enciende. */
export function damageCover(
  state: SimulationState,
  { cover: index, damage, by }: { cover: number; damage: number; by: PlayerId | null },
  { covers, room }: GameContent,
): SimulationEvent {
  let cover = state.covers.find((candidate) => candidate.index === index);
  if (!cover) {
    cover = { index, health: covers.health, fuse: null, litBy: null };
    state.covers.push(cover);
  }
  cover.health -= damage;
  if (cover.health > 0 || cover.fuse !== null) return { type: 'coverHit', cover: index };
  if (!room.covers[index]?.explosive) return { type: 'coverBroken', cover: index };
  cover.fuse = secondsToTicks(covers.explosive.fuse);
  cover.litBy = by;
  return { type: 'coverLit', cover: index };
}
