import type { GameContent } from '../../content/schemas';
import { nextRandom } from '../../random/random';
import { secondsToTicks } from '../../simulation-constants';
import { contentOf } from '../enemies/enemy-kind';
import type { SimulationEvent } from '../events';
import { standing } from '../health';
import type { SimulationState } from '../simulation-state';
import { advanceFall, nearestTo, tossFrom } from './falling';

/** Cada tipo de enemigo la suelta con su chance. */
export function dropHealth(
  { healthDrops, random }: SimulationState,
  events: readonly SimulationEvent[],
  content: GameContent,
): void {
  for (const event of events) {
    if (event.type !== 'enemyKilled') continue;
    const { healthDrop } = contentOf(event, content);
    if (healthDrop === 0 || nextRandom(random) >= healthDrop) continue;
    const id = healthDrops.nextId++;
    healthDrops.lying.push({ id, ...tossFrom(random, event, content), ticks: 0 });
  }
}

/** Caen, y desaparecen un rato después de tocar el piso. */
export function advanceHealthDrops({ healthDrops }: SimulationState, content: GameContent): void {
  const { bodyRadius, duration } = content.healthDrops;
  for (const drop of healthDrops.lying) {
    if (drop.landed) drop.ticks++;
    advanceFall(drop, bodyRadius, content);
  }
  const lasts = secondsToTicks(duration);
  healthDrops.lying = healthDrops.lying.filter(({ ticks }) => ticks < lasts);
}

/** Cura solo a quien la agarra. El que tiene la vida llena la deja para otro. */
export function pickUpHealth(
  { healthDrops, players }: SimulationState,
  content: GameContent,
): SimulationEvent[] {
  const { heal, pickup } = content.healthDrops;
  const { health: most } = content.players;
  const events: SimulationEvent[] = [];
  healthDrops.lying = healthDrops.lying.filter((drop) => {
    const hurt = standing(players).filter(({ health }) => health < most);
    const player = nearestTo(drop, hurt, pickup);
    if (!player) return true;
    const before = player.health;
    player.health = Math.min(most, before + heal);
    events.push({ type: 'healthPicked', playerId: player.id, healed: player.health - before });
    return false;
  });
  return events;
}
