import { exitFrom, isInside, type Rect } from '../../collision/collision';
import type { GameContent } from '../../content/schemas';
import { secondsToTicks } from '../../simulation-constants';
import { damageEnemy } from '../enemies/enemy-damage';
import type { SimulationEvent } from '../events';
import { hurt, standing } from '../health';
import type { SimulationState } from '../simulation-state';

/**
 * Hace cuántos pasos que cayeron. Van todas juntas y a ritmo fijo: alcanza con el paso de la partida,
 * sin guardar nada en el estado.
 */
export function ticksSinceStrike(tick: number, { hazards }: Pick<GameContent, 'hazards'>): number {
  return tick % secondsToTicks(hazards.press.interval);
}

/** Caen a ritmo fijo sobre lo que haya abajo, también en el aire. La baja no es de nadie. */
export function advancePresses(state: SimulationState, content: GameContent): SimulationEvent[] {
  // En el primer paso de la partida nadie vio el aviso.
  if (state.tick === 0 || ticksSinceStrike(state.tick, content) !== 0) return [];
  return content.room.hazards.flatMap(({ type, area }) =>
    type === 'press' ? strike(state, area, content) : [],
  );
}

function strike(state: SimulationState, area: Rect, content: GameContent): SimulationEvent[] {
  const { damage } = content.hazards.press;
  const center = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
  const under = state.enemies.alive.filter(({ position }) => isInside(position, area));
  const events: SimulationEvent[] = [{ type: 'pressFell', position: center }];
  for (const enemy of under) {
    // Viene de arriba: ningún escudo la frena.
    const blow = { damage: damage.enemies, push: null, by: null, from: null, puddle: null };
    events.push(...damageEnemy(state, enemy, blow, content).events);
  }
  for (const player of standing(state.players)) {
    if (player.safeTicks > 0 || !isInside(player.position, area)) continue;
    const push = exitFrom(player.position, content.players.bodyRadius, area);
    events.push(hurt(state, { player, from: center, damage: damage.players, push }, content));
  }
  return events;
}
