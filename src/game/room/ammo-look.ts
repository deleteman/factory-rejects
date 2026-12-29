import type { WeaponState } from '../../core/simulation/simulation-state';

/** Los cuadros de `hud/anillo_municion`: del primer pedacito a la vuelta entera. */
const FRAMES = 32;
const LOW = 0.2;
const BLINK_TICKS = 8;

export interface AmmoLook {
  /** Cuánto del anillo queda. `null` si no hay nada para mostrar. */
  frame: number | null;
  /** En rojo en este paso. */
  warning: boolean;
}

/** La munición en los pies: el anillo se vacía con los tiros, y titila en rojo cuando queda poco. */
export function ammoLook(
  weapon: Pick<WeaponState, 'shots'> | null,
  total: number,
  tick: number,
): AmmoLook {
  if (!weapon) return { frame: null, warning: false };
  const left = Math.min(1, weapon.shots / total);
  return {
    frame: left > 0 ? Math.ceil(left * FRAMES) - 1 : null,
    warning: left <= LOW && Math.floor(tick / BLINK_TICKS) % 2 === 0,
  };
}
