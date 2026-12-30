import { STREAK_LEVELS, type GameContent, type StreakLevel } from '../content/schemas';
import type { PlayerId } from '../simulation/commands';
import { contentOf } from '../simulation/enemies/enemy-kind';
import type { SimulationEvent } from '../simulation/events';
import { isDown } from '../simulation/health';
import type { PlayerState, SimulationState } from '../simulation/simulation-state';
import { secondsToTicks } from '../simulation-constants';

type StreakContent = Pick<GameContent, 'streak'>;

/** `null` sin ninguna baja seguida. */
export function levelOf(kills: number, { streak }: StreakContent): StreakLevel | null {
  return STREAK_LEVELS.findLast((level) => kills >= streak.levels[level].from) ?? null;
}

/** Cuántos pasos hay para la próxima baja con esas. */
export function timeFor(kills: number, content: StreakContent): number {
  const level = levelOf(kills, content);
  return level === null ? 0 : secondsToTicks(content.streak.levels[level].time);
}

function killsBy(playerId: PlayerId, events: readonly SimulationEvent[]): number {
  return events.filter((event) => event.type === 'enemyKilled' && event.killers.includes(playerId))
    .length;
}

/** Si le sacó vida a uno de los que tardan más en caer. Lo que frena el escudo no cuenta. */
function hitSlowOne(
  playerId: PlayerId,
  events: readonly SimulationEvent[],
  content: GameContent,
): boolean {
  return events.some(
    (event) =>
      event.type === 'damageDealt' &&
      event.playerId === playerId &&
      contentOf(event, content).refillsStreak,
  );
}

/** La deja en esas bajas. Sin ninguna Streak, no hay nada que cortar. */
function cut(
  player: PlayerState,
  killsLeft: (lost: StreakLevel) => number,
  content: GameContent,
): SimulationEvent[] {
  const lost = levelOf(player.streak.kills, content);
  if (lost === null) return [];
  const kills = killsLeft(lost);
  player.streak = { kills, left: timeFor(kills, content) };
  return [{ type: 'streakCut', playerId: player.id, lost, level: levelOf(kills, content) }];
}

function advanceOne(
  player: PlayerState,
  { events, frozen }: { events: readonly SimulationEvent[]; frozen: boolean },
  content: GameContent,
): SimulationEvent[] {
  const { id: playerId, streak } = player;
  // Sumarse o quedar trabado no es caer.
  if (player.comeback && player.comeback.arriving !== null) return [];
  if (isDown(player)) return cut(player, () => 0, content);
  const kills = killsBy(playerId, events);
  if (kills > 0) {
    const before = levelOf(streak.kills, content);
    streak.kills += kills;
    streak.left = timeFor(streak.kills, content);
    const level = levelOf(streak.kills, content);
    return level === null || level === before ? [] : [{ type: 'streakRaised', playerId, level }];
  }
  if (streak.kills === 0) return [];
  if (hitSlowOne(playerId, events, content)) streak.left = timeFor(streak.kills, content);
  else if (!frozen) streak.left--;
  if (streak.left > 0) return [];
  // Se le acabó el tiempo: baja un nivel.
  return cut(player, (lost) => content.streak.levels[lost].cutTo, content);
}

/** Al final de cada paso, con todo lo que pasó: suma las bajas de cada uno y corta la que se quedó sin tiempo. */
export function advanceStreaks(
  state: SimulationState,
  events: readonly SimulationEvent[],
  content: GameContent,
): SimulationEvent[] {
  // Sin enemigos en la sala no hay a quién pegarle: el tiempo espera.
  const frozen = state.enemies.alive.length === 0;
  return state.players.flatMap((player) => advanceOne(player, { events, frozen }, content));
}
