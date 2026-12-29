import { createSimulation, type SimulationState } from '../simulation/simulation-state';
import { stepSimulation } from '../simulation/step-simulation';
import { checksumOf } from './checksum';
import { copyOf, type Replay } from './replay';

export interface ReplayResult {
  state: SimulationState;
  /** Primer paso de la grabación, contando desde 1, que no salió igual que en la grabación, o `null` si toda la partida es idéntica. */
  divergedAt: number | null;
}

/** Repite una partida grabada. Si algo sale distinto, frena en ese paso y deja ver el estado. */
export function playReplay(replay: Replay): ReplayResult {
  const state = replay.start ? copyOf(replay.start) : createSimulation(replay.seed);
  let played = 0;
  for (const run of replay.runs) {
    for (let step = 0; step < run.ticks; step++) {
      stepSimulation(state, run.commands, replay.content);
      played++;
      if (checksumOf(state) !== replay.checksums[played - 1]) {
        return { state, divergedAt: played };
      }
    }
  }
  return { state, divergedAt: null };
}
