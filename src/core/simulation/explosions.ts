import { overlaps, type Rect } from '../collision/collision';
import { bulletTargets } from '../collision/room-solids';
import { clamp, type Vector } from '../math/vector';
import type { GameContent } from '../content/schemas';
import { distanceBetween } from '../navigation/chase-field';
import type { PlayerId } from './commands';
import { damageCover, isBroken } from './covers';
import type { SimulationEvent } from './events';
import { standing } from './health';
import { pushAway } from './push';
import { damageRat, ratTarget } from './rats/rat-damage';
import type { SimulationState } from './simulation-state';

interface Explosion {
  /** Como en un tiro: el punto del piso que tiene debajo, y la altura desde la que se disparó. */
  position: Vector;
  height: number;
  damage: number;
  radius: number;
  /** Cuánto corre a los jugadores que alcanza. */
  push: number;
  /** Cuánto corre a las Rats que alcanza. */
  knockback: number;
  /** Al que la causó no lo empuja. `null` si es de un barril: empuja a todos. */
  playerId: PlayerId | null;
}

/** Una Rat a la que le pegó algo de la cadena. */
export interface RatHit {
  rat: number;
  killed: boolean;
  /** Si es la primera a la que le pega ese tiro o esa explosión. */
  first: boolean;
  /** Dónde estaba, contado igual que la posición de un tiro. */
  position: Vector;
}

export function middleOf({ x, y, width, height }: Rect): Vector {
  return { x: x + width / 2, y: y + height / 2 };
}

function distanceTo({ x, y }: Vector, area: Rect): number {
  const nearest = {
    x: clamp(x, area.x, area.x + area.width),
    y: clamp(y, area.y, area.y + area.height),
  };
  return distanceBetween({ x, y }, nearest);
}

/**
 * Daña a las Rats y a las coberturas que alcanza, donde se las ve en la pantalla, y empuja a los
 * jugadores sin dañarlos. Nada le hace de escudo a otra cosa. Devuelve las Rats de la más cercana a
 * la más lejana.
 */
export function explode(
  state: SimulationState,
  { position, height, damage, radius, push, knockback, playerId }: Explosion,
  content: GameContent,
): { events: SimulationEvent[]; hits: RatHit[] } {
  const { players, room } = content;
  const events: SimulationEvent[] = [
    { type: 'explosion', position: { ...position }, height, radius },
  ];
  const reached = state.rats.alive
    .map((rat) => {
      const area = ratTarget(rat, { height }, content);
      return { rat, position: middleOf(area), distance: distanceTo(position, area) };
    })
    .filter(({ distance }) => distance < radius)
    .sort((one, other) => one.distance - other.distance);
  const hits = reached.map(({ rat, position: middle }, index) => {
    const away = knockback > 0 ? pushAway(position, middle, knockback) : null;
    const event = damageRat(state, rat, { damage, push: away });
    events.push(event);
    const killed = event.type === 'ratKilled';
    return { rat: rat.id, killed, first: index === 0, position: middle };
  });
  // Lo que sigue se mide en el piso: ahí, el centro está debajo de donde se la ve.
  const center = { x: position.x, y: position.y - height };
  const reach = { overCovers: false, overPlatforms: true, handHeight: players.handHeight };
  for (const { cover, areas } of bulletTargets(room, reach)) {
    if (cover === undefined || isBroken(state, cover)) continue;
    if (!areas.some((area) => overlaps(center, radius, area))) continue;
    events.push(damageCover(state, { cover, damage }, content));
  }
  for (const player of standing(state.players)) {
    const seen = { x: player.position.x, y: player.position.y - player.height };
    if (player.id === playerId) continue;
    if (distanceBetween(center, seen) >= radius + players.bodyRadius) continue;
    player.push = pushAway(center, seen, push);
  }
  return { events, hits };
}
