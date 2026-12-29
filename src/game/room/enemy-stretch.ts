import type { EnemyContent } from '../../core/content/schemas';
import type { EnemyMotion } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';
import type { Stretch } from './jump-stretch';

const CROUCH = 0.35;
/** Se agacha rápido y queda así: el aviso se tiene que leer desde el principio. */
const CROUCH_TICKS = secondsToTicks(0.12);
const AIR_STRETCH = 0.2;

/** Cuánto se estira un enemigo: chato mientras avisa el brinco y alto al saltar. */
export function enemyStretch(motion: EnemyMotion, { hop }: EnemyContent): Stretch {
  let amount = 0;
  if (motion.type === 'warning') amount = -CROUCH * Math.min(1, motion.ticks / CROUCH_TICKS);
  else if (motion.type === 'airborne') {
    const progress = motion.ticks / secondsToTicks(hop.duration);
    amount = AIR_STRETCH * Math.min(1, Math.abs(1 - 2 * progress));
  }
  return { x: 1 - amount, y: 1 + amount };
}
