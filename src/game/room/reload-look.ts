import type { WeaponState } from '../../core/simulation/simulation-state';

/** Los cuadros de `hud/anillo_recarga`: del primer pedacito a la vuelta entera. */
const FRAMES = 32;
// Una más corta que esto, como la de la SMG, sería un parpadeo sin parar en los pies.
const SHORTEST_TICKS = 15;

/** Qué cuadro de la recarga se ve entre un tiro y otro. `null` si no hay nada que esperar. */
export function reloadFrame(
  weapon: Pick<WeaponState, 'shots' | 'cooldown'> | null,
  total: number,
): number | null {
  if (!weapon || weapon.shots === 0 || weapon.cooldown === 0 || total < SHORTEST_TICKS) return null;
  const done = 1 - weapon.cooldown / total;
  return Math.min(FRAMES - 1, Math.max(0, Math.floor(done * FRAMES)));
}
