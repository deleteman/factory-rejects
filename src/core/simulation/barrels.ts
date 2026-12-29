import type { GameContent } from '../content/schemas';
import type { SimulationEvent } from './events';
import { explode } from './explosions';
import type { SimulationState } from './simulation-state';

/** Los barriles encendidos arden un paso más, y los que se quedan sin mecha explotan. */
export function advanceFuses(state: SimulationState, content: GameContent): SimulationEvent[] {
  // Primero todos y después las explosiones: el que se enciende recién arde desde el próximo paso.
  const ready = state.covers.filter((cover) => {
    if (cover.fuse !== null) cover.fuse--;
    return cover.fuse === 0;
  });
  return ready.flatMap((cover) => {
    cover.fuse = null;
    const broken: SimulationEvent = { type: 'coverBroken', cover: cover.index };
    const footprint = content.room.covers[cover.index]?.footprint;
    if (!footprint) return [broken];
    const { x, y, width, height } = footprint;
    const { damage, radius, push } = content.covers.explosive;
    const position = { x: x + width / 2, y: y + height / 2 };
    const { litBy: playerId } = cover;
    const by = playerId === null ? null : { playerId, critChance: 0, ignoresShields: false };
    const blast = { position, height: 0, damage, radius, push, knockback: 0, by, barrel: true };
    return [broken, ...explode(state, blast, content).events];
  });
}
