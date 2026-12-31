import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseReplay } from '../../src/core/replay/parse-replay';
import { playReplay } from '../../src/core/replay/play-replay';
import type { SimulationEvent } from '../../src/core/simulation/events';

const DIRECTORY = 'tests/replays';
// Son partidas enteras: con `npm run check`, que corre todo a la vez, no entran en los 5 s de siempre.
const TIMEOUT_MS = 120_000;

export const REPLAYS = readdirSync(DIRECTORY).filter((file) => file.endsWith('.json'));

export const everyOne = (type: string, names: readonly string[]) =>
  names.map((name) => `${type} ${name}`);

export interface Covered {
  file: string;
  has: string;
  /** Si al grabarla de nuevo faltara algo de esto, dejaría de cuidarlo sin que nadie lo note. */
  wanted: string[];
}

/** Un aviso, con su arma, su tipo de enemigo o de charco, o su nivel. */
function namesOf(event: SimulationEvent): string[] {
  return [
    event.type,
    ...('chassis' in event ? [`${event.type} ${event.chassis}`] : []),
    ...('kind' in event ? [`${event.type} ${event.kind}`] : []),
    ...(event.type === 'streakRaised' ? [`streakRaised ${event.level}`] : []),
    ...(event.type === 'damageDealt' && event.critical ? [`critical ${event.kind}`] : []),
  ];
}

/** A quien le pega una prensa se lo avisa enseguida después de que cae. */
function underPress(events: readonly SimulationEvent[]): string[] {
  const fall = events.findIndex(({ type }) => type === 'pressFell');
  return fall < 0 ? [] : [`press ${events[fall + 1]?.type ?? 'nobody'}`];
}

/**
 * Juega la grabación una sola vez, y mira que salga idéntica y que tenga lo suyo. Si cambia,
 * `divergedAt` dice el primer paso distinto. No se regenera sin saber por qué.
 */
export function checkReplay({ file, has, wanted }: Covered): void {
  it(
    `${file} se repite idéntica sin abrir el juego, y tiene ${has}`,
    () => {
      const seen = new Set<string>();
      const replay = parseReplay(JSON.parse(readFileSync(`${DIRECTORY}/${file}`, 'utf8')));
      const { divergedAt } = playReplay(replay, (events) => {
        for (const name of [...events.flatMap(namesOf), ...underPress(events)]) seen.add(name);
      });
      expect(divergedAt).toBeNull();
      expect([...seen]).toEqual(expect.arrayContaining(wanted));
    },
    TIMEOUT_MS,
  );
}
