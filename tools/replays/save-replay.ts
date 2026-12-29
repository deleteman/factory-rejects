import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseReplay } from '../../src/core/replay/parse-replay';
import { playReplay } from '../../src/core/replay/play-replay';

interface SavedReplay {
  name: string;
  steps: number;
  divergedAt: number | null;
}

/** Guarda una partida que llegó del navegador y la repite, para saber enseguida si sale igual. */
export function saveReplay(directory: string, data: unknown, date: Date): SavedReplay {
  const replay = parseReplay(data);
  // El formato sueco es `2026-12-27 20:05:09`: ordena por fecha.
  const name = `partida-${date.toLocaleString('sv').replace(/[ :]/g, '-')}.json`;
  writeFileSync(join(directory, name), `${JSON.stringify(replay)}\n`, { flag: 'wx' });
  return { name, steps: replay.checksums.length, divergedAt: playReplay(replay).divergedAt };
}
