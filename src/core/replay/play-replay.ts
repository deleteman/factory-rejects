import { createSimulation, type SimulationState } from '../simulation/simulation-state';
import { stepSimulation } from '../simulation/step-simulation';
import { checksumOf } from './checksum';
import type { Replay } from './replay';

export interface ReplayResult {
  state: SimulationState;
  /** Primer paso que no salió igual que en la grabación, o `null` si toda la partida es idéntica. */
  divergedAt: number | null;
}

/** Repite una partida grabada. Si algo sale distinto, frena en ese paso y deja ver el estado. */
export function playReplay(replay: Replay): ReplayResult {
  const state = createSimulation(replay.seed);
  for (const run of replay.runs) {
    for (let step = 0; step < run.ticks; step++) {
      stepSimulation(state, run.commands, replay.content);
      if (checksumOf(state) !== replay.checksums[state.tick - 1]) {
        return { state, divergedAt: state.tick };
      }
    }
  }
  return { state, divergedAt: null };
}
