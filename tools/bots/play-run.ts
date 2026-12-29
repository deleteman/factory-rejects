import type { GameContent, StreakLevel } from '../../src/core/content/schemas';
import type { PlayerId } from '../../src/core/simulation/commands';
import type { SimulationEvent } from '../../src/core/simulation/events';
import { createSimulation } from '../../src/core/simulation/simulation-state';
import { stepSimulation } from '../../src/core/simulation/step-simulation';
import { TICKS_PER_SECOND } from '../../src/core/simulation-constants';
import { levelOf } from '../../src/core/streak/streak';
import { createBot, playStep } from '../../src/input/bot';

export interface RunOptions {
  seed: number;
  players: number;
  minutes: number;
}

/** Lo que pasó en una partida. Los tiempos van en pasos. */
export interface RunReport {
  seed: number;
  players: number;
  /** Si cayeron todos antes del final. Ahí termina. */
  fell: boolean;
  ticks: number;
  wave: number;
  /** Entre todos los jugadores. */
  downs: number;
  cuts: number;
  kills: number;
  weapons: number;
  healed: number;
  /** Cuántos pasos pasó cada jugador en cada nivel, sumados. */
  levels: Record<StreakLevel | 'none', number>;
}

const PLAYER_IDS: readonly PlayerId[] = [0, 1, 2, 3];

/** Los bots juegan una partida entera. Con la misma semilla y el mismo contenido, sale igual. */
export function playRun({ seed, players, minutes }: RunOptions, content: GameContent): RunReport {
  const state = createSimulation(seed);
  const ids = PLAYER_IDS.slice(0, players);
  const bots = ids.map((playerId) => createBot(playerId, seed * PLAYER_IDS.length + playerId));
  const report: RunReport = {
    ...{ seed, players, fell: false, ticks: 0, wave: 0 },
    ...{ downs: 0, cuts: 0, kills: 0, weapons: 0, healed: 0 },
    levels: { none: 0, x1: 0, x2: 0, x3: 0 },
  };
  stepSimulation(
    state,
    ids.map((playerId) => ({ type: 'join', playerId })),
    content,
  );
  const end = minutes * 60 * TICKS_PER_SECOND;
  while (report.ticks < end && !report.fell) {
    const commands = bots.map((bot) => playStep(bot, state, content));
    for (const event of stepSimulation(state, commands, content)) count(report, event);
    for (const { streak } of state.players) {
      report.levels[levelOf(streak.kills, content) ?? 'none']++;
    }
    report.ticks++;
    report.wave = Math.max(report.wave, state.enemies.wave);
    report.fell = state.players.every(({ health }) => health <= 0);
  }
  report.weapons = state.floorWeapons.nextId;
  return report;
}

function count(report: RunReport, event: SimulationEvent): void {
  if (event.type === 'playerDown') report.downs++;
  if (event.type === 'streakCut') report.cuts++;
  if (event.type === 'enemyKilled') report.kills++;
  if (event.type === 'healthPicked') report.healed += event.healed;
}
