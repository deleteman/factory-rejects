import type { GameContent } from '../content/schemas';
import type { SimulationCommand } from '../simulation/commands';
import type { SimulationState } from '../simulation/simulation-state';
import { checksumOf } from './checksum';

export const REPLAY_VERSION = 1;

/** Pasos seguidos con las mismas acciones. */
export interface CommandRun {
  ticks: number;
  commands: SimulationCommand[];
}

/** Todo lo que hace falta para repetir una partida, y para saber si salió igual. */
export interface Replay {
  version: typeof REPLAY_VERSION;
  seed: number;
  /** Cómo estaba la partida al empezar a grabar, si ya venía empezada. */
  start?: SimulationState | undefined;
  /** El contenido con el que se jugó: cambiar un número en `content/` no rompe la grabación. */
  content: GameContent;
  runs: CommandRun[];
  /** Resumen del estado después de cada paso. */
  checksums: number[];
}

// Los controles y el panel pueden reutilizar y modificar sus objetos: la grabación se queda con una copia.
export function copyOf<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createReplay(seed: number, content: GameContent, start?: SimulationState): Replay {
  return {
    version: REPLAY_VERSION,
    seed,
    ...(start && { start: copyOf(start) }),
    content: copyOf(content),
    runs: [],
    checksums: [],
  };
}

/** Suma un paso a la grabación. Se llama después de `stepSimulation`, con el estado que quedó. */
export function recordStep(
  replay: Replay,
  commands: readonly SimulationCommand[],
  state: SimulationState,
): void {
  const last = replay.runs.at(-1);
  if (last && JSON.stringify(last.commands) === JSON.stringify(commands)) last.ticks++;
  else replay.runs.push({ ticks: 1, commands: copyOf([...commands]) });
  replay.checksums.push(checksumOf(state));
}
