import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseReplay } from '../../src/core/replay/parse-replay';
import { playReplay } from '../../src/core/replay/play-replay';
import { CHASSIS_NAMES } from '../../src/core/content/schemas';
import { createSimulation } from '../../src/core/simulation/simulation-state';
import { stepSimulation } from '../../src/core/simulation/step-simulation';

const DIRECTORY = 'tests/replays';
const read = (file: string) =>
  parseReplay(JSON.parse(readFileSync(`${DIRECTORY}/${file}`, 'utf8')));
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
    expect(playReplay(read(file)).divergedAt).toBeNull();
  },
  TIMEOUT_MS,
);

// Si al grabarla de nuevo faltara algo de esto, dejaría de cuidarlo sin que nadie lo note.
it(
  'en una se usan las tres armas, se tiran, se agarran del piso y se comen piezas',
  () => {
    const { seed, content, runs } = read('chrome-tirar-y-comer.json');
    const state = createSimulation(seed);
    const seen = new Set<string>();
    for (const { ticks, commands } of runs) {
      for (let tick = 0; tick < ticks; tick++) {
        for (const event of stepSimulation(state, commands, content)) {
          seen.add('chassis' in event ? `${event.type} ${event.chassis}` : event.type);
        }
      }
    }
    const withWeapons = ['weaponFired', 'weaponThrown', 'weaponExploded', 'weaponPicked'].flatMap(
      (type) => CHASSIS_NAMES.map((chassis) => `${type} ${chassis}`),
    );
    expect([...seen]).toEqual(expect.arrayContaining([...withWeapons, 'pieceEaten', 'playerDown']));
  },
  TIMEOUT_MS,
);
