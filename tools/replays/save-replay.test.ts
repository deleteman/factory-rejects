import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parseReplay } from '../../src/core/replay/parse-replay';
import { saveReplay } from './save-replay';

// Repite una partida entera: con `npm run check`, que corre todo a la vez, no entra en los 5 s de siempre.
const TIMEOUT_MS = 120_000;
const DATE = new Date(2026, 11, 27, 20, 5, 9);
const replay = parseReplay(JSON.parse(readFileSync('tests/replays/dos-jugadores.json', 'utf8')));
let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'replays-'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, maxRetries: 5, retryDelay: 100 });
});

it(
  'guarda la partida con fecha y hora, y avisa si Node la repite idéntica',
  () => {
    const saved = saveReplay(directory, replay, DATE);
    expect(saved).toEqual({
      name: 'partida-2026-12-27-20-05-09.json',
      steps: 900,
      divergedAt: null,
    });
    expect(JSON.parse(readFileSync(join(directory, saved.name), 'utf8'))).toEqual(replay);
  },
  TIMEOUT_MS,
);

it('una que no sale igual se guarda para investigarla, y dice en qué paso', () => {
  const checksums = replay.checksums.with(9, 0);
  expect(saveReplay(directory, { ...replay, checksums }, DATE).divergedAt).toBe(10);
});

it('una inválida no se guarda', () => {
  expect(() => saveReplay(directory, { version: 1 }, DATE)).toThrow('Partida grabada inválida');
  expect(readdirSync(directory)).toEqual([]);
});
