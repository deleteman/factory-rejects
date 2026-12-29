import { overlaps } from '../../collision/collision';
import type { GameContent } from '../../content/schemas';
import { damageCover, isBroken } from '../covers';
import type { SimulationEvent } from '../events';
import type { SimulationState } from '../simulation-state';
import { contentOf } from './enemy-kind';

/** Los que avanzan sobre las coberturas rompen las que tocan. `content` trae la sala entera. */
export function smashCovers(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  for (const enemy of state.enemies.alive) {
    const { smashesCovers, bodyRadius } = contentOf(enemy, content);
    if (!smashesCovers) continue;
    for (const [cover, { footprint, top = Infinity }] of content.room.covers.entries()) {
      if (!footprint || top <= enemy.height || isBroken(state, cover)) continue;
      if (state.covers.some(({ index, fuse }) => index === cover && fuse !== null)) continue;
      if (!overlaps(enemy.position, bodyRadius, footprint)) continue;
      events.push(damageCover(state, { cover, damage: content.covers.health, by: null }, content));
    }
  }
  return events;
}
