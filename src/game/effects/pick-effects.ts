import type { SimulationEvent } from '../../core/simulation/events';

type EventOf<Type extends SimulationEvent['type']> = Extract<SimulationEvent, { type: Type }>;
export type EffectEvent = EventOf<
  | 'bulletHit'
  | 'explosion'
  | 'weaponExploded'
  | 'pieceEaten'
  | 'playerReturned'
  | 'playerArrived'
  | 'playerLeft'
  | 'playerRescued'
>;

/** Con más en un mismo cuadro no se distingue nada, y la pelea se traba. */
export const MAX_PER_FRAME = 12;

/** Si no entran todos, lo que hizo alguien a propósito va antes que las chispas. */
const PRIORITY: Readonly<Record<EffectEvent['type'], number>> = {
  pieceEaten: 0,
  weaponExploded: 1,
  playerReturned: 1,
  playerArrived: 1,
  playerLeft: 1,
  playerRescued: 1,
  explosion: 2,
  bulletHit: 3,
};

export function isEffect(event: SimulationEvent): event is EffectEvent {
  return event.type in PRIORITY;
}

/** Los que se muestran en este cuadro: los más importantes, y entre iguales, los primeros. */
export function pickEffects(events: readonly EffectEvent[]): EffectEvent[] {
  return events
    .toSorted((one, other) => PRIORITY[one.type] - PRIORITY[other.type])
    .slice(0, MAX_PER_FRAME);
}
