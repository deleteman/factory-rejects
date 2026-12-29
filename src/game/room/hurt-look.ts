import type { PlayerState } from '../../core/simulation/simulation-state';

const FLASH_TICKS = 4;
const BLINK_TICKS = 4;
const BLINK_ALPHA = 0.45;
const FALL_TICKS = 10;

/** Un poco más que lo que tarda en morder otra vez: no titila entre una y otra. */
const SCALD_TICKS = 10;
const SCALD_BLINK_TICKS = 6;
/** Con qué se tiñe quien pisa cada charco. */
const SCALD_COLORS: Partial<Record<string, number>> = { acid: 0x86e04a, lava: 0xffa050 };

/** El color de quien está pisando un charco: va y viene, para que se note. `null` si no lo pisa. */
export function scaldTint({ kind, at }: { kind: string; at: number }, tick: number): number | null {
  if (tick - at >= SCALD_TICKS || Math.floor(tick / SCALD_BLINK_TICKS) % 2 === 1) return null;
  return SCALD_COLORS[kind] ?? null;
}

const HEAL = { ticks: 24, blink: 4, color: 0x8dff8d };

/** Recién curado, titila en verde un momento. */
export function healTint(ticksSinceHeal: number): number | null {
  if (ticksSinceHeal >= HEAL.ticks || Math.floor(ticksSinceHeal / HEAL.blink) % 2 === 1)
    return null;
  return HEAL.color;
}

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
