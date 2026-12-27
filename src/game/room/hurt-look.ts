import type { PlayerState } from '../../core/simulation/simulation-state';

const FLASH_TICKS = 4;
const BLINK_TICKS = 4;
const BLINK_ALPHA = 0.45;
const FALL_TICKS = 10;

export interface HurtLook {
  /** Todo blanco: recién le pegaron. */
  flash: boolean;
  alpha: number;
  /** Cuánto se inclinó al caer, de 0 a 1. */
  fallen: number;
}

/** Cómo se ve un golpe: destello, parpadeo mientras no le pueden pegar y, si cae, queda acostado. */
export function hurtLook(
  { health, safeTicks }: Pick<PlayerState, 'health' | 'safeTicks'>,
  ticksSinceHit: number,
): HurtLook {
  const flash = ticksSinceHit < FLASH_TICKS;
  if (health <= 0) return { flash, alpha: 1, fallen: Math.min(1, ticksSinceHit / FALL_TICKS) };
  const dim = !flash && safeTicks > 0 && Math.floor(safeTicks / BLINK_TICKS) % 2 === 1;
  return { flash, alpha: dim ? BLINK_ALPHA : 1, fallen: 0 };
}
