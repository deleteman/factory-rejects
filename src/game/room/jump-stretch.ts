import type { PlayerContent } from '../../core/content/schemas';
import type { PlayerMotion } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';

const AIR_STRETCH = 0.18;
const LANDING_SQUASH = 0.28;
/** El aplastado dura menos que el aterrizaje lento: es un golpe, no una pose. */
const SQUASH_TICKS = secondsToTicks(0.13);

export interface Stretch {
  x: number;
  y: number;
}

/** Cuánto se estira el cuerpo: alto al subir y al bajar, normal arriba de todo y chato al caer. */
export function jumpStretch(motion: PlayerMotion, { jump }: PlayerContent): Stretch {
  let amount = 0;
  if (motion.type === 'airborne') {
    const progress = motion.ticks / secondsToTicks(jump.duration);
    amount = AIR_STRETCH * Math.min(1, Math.abs(1 - 2 * progress));
  } else if (motion.type === 'landing') {
    amount = -LANDING_SQUASH * Math.max(0, 1 - motion.ticks / SQUASH_TICKS);
  }
  return { x: 1 - amount, y: 1 + amount };
}
