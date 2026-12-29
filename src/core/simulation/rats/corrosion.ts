import type { GameContent } from '../../content/schemas';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { SimulationEvent } from '../events';
import { middleOf } from '../explosions';
import { addBullets } from '../shooting';
import type { SimulationState } from '../simulation-state';
import { releaseFrom } from '../volley';
import { damageRat, ratTarget } from './rat-damage';

/** Las Rats con ácido pierden vida cada segundo. Si alguna muere así, es una baja de quien le tiró. */
export function advanceCorrosion(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  for (const rat of [...state.rats.alive]) {
    const { corrosion } = rat;
    if (!corrosion || --corrosion.nextBite > 0) continue;
    corrosion.nextBite = TICKS_PER_SECOND;
    corrosion.bitesLeft--;
    if (corrosion.bitesLeft === 0) rat.corrosion = null;
    const { damage, source } = corrosion;
    const event = damageRat(state, rat, { damage, push: null });
    events.push(event);
    if (event.type !== 'ratKilled') continue;
    const position = middleOf(ratTarget(rat, source, content));
    // El golpe ya fue antes: On Hit no vuelve a actuar.
    const hit = { rat: rat.id, killed: true, first: false, position };
    const next = releaseFrom(state, source, hit, content);
    events.push(...next.events);
    addBullets(state, next.bullets);
  }
  return events;
}
