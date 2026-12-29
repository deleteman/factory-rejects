import type { GameContent, StreakLevel } from '../../core/content/schemas';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { levelOf, timeFor } from '../../core/streak/streak';

/** Desde qué parte del tiempo avisa que se corta. */
const WARNING_PART = 0.4;
const BLINK_TICKS = 6;
const CUT_TICKS = 45;

export interface StreakMoment {
  tick: number;
  /** Bajas que todavía van volando hacia el panel. */
  pending: number;
  /** Si el tiempo está frenado, porque no queda ningún enemigo. */
  frozen: boolean;
  /** Cuándo se cortó por última vez. */
  cutAt: number | null;
}

export interface StreakLook {
  count: number;
  /** El que corresponde al número que se ve. */
  level: StreakLevel;
  /** De 0 a 1. */
  time: number;
  color: StreakLevel | 'warning';
}

/** Al cortarse queda en cero o al principio de x2. Con otra baja, ya empezó de nuevo. */
function isAsCut(kills: number, { streak }: Pick<GameContent, 'streak'>): boolean {
  return kills === 0 || Object.values(streak.levels).some(({ cutTo }) => cutTo === kills);
}

/** Lo que muestra la Streak de un jugador. `null` si no tiene ninguna. */
export function streakLook(
  { kills, left }: PlayerState['streak'],
  content: Pick<GameContent, 'streak'>,
  { tick, pending, frozen, cutAt }: StreakMoment,
): StreakLook | null {
  const settled = levelOf(kills, content);
  const justCut = cutAt !== null && tick - cutAt < CUT_TICKS && isAsCut(kills, content);
  if (settled === null && !justCut) return null;
  const count = Math.max(0, kills - pending);
  const level = levelOf(count, content) ?? 'x1';
  const time = settled === null ? 0 : Math.min(1, left / timeFor(kills, content));
  const blinks = !frozen && time < WARNING_PART && Math.floor(tick / BLINK_TICKS) % 2 === 0;
  return { count, level, time, color: justCut || blinks ? 'warning' : level };
}
