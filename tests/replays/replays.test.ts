import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseReplay } from '../../src/core/replay/parse-replay';
import { playReplay } from '../../src/core/replay/play-replay';

const DIRECTORY = 'tests/replays';
const files = readdirSync(DIRECTORY).filter((file) => file.endsWith('.json'));

it('hay partidas grabadas para repetir', () => {
  expect(files).not.toEqual([]);
});

// Son partidas enteras: con `npm run check`, que corre todo a la vez, no entran en los 5 s de siempre.
const TIMEOUT_MS = 30_000;

// Si una cambia, `divergedAt` dice el primer paso distinto. No se regenera sin saber por qué.
it.each(files)(
  '%s se repite idéntica sin abrir el juego',
  (file) => {
    const replay = parseReplay(JSON.parse(readFileSync(`${DIRECTORY}/${file}`, 'utf8')));
    expect(playReplay(replay).divergedAt).toBeNull();
  },
  TIMEOUT_MS,
);
