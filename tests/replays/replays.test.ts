import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseReplay } from '../../src/core/replay/parse-replay';
import { playReplay } from '../../src/core/replay/play-replay';
import { CHASSIS_NAMES } from '../../src/core/content/schemas';
import type { SimulationEvent } from '../../src/core/simulation/events';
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

/** Todo lo que pasa en una partida. */
function whatHappensIn(file: string): string[] {
  const { seed, content, runs } = read(file);
  const state = createSimulation(seed);
  const seen = new Set<string>();
  for (const { ticks, commands } of runs) {
    for (let tick = 0; tick < ticks; tick++) {
      const events = stepSimulation(state, commands, content);
      for (const name of [...events.flatMap(namesOf), ...underPress(events)]) seen.add(name);
    }
  }
  return [...seen];
}

const everyOne = (type: string, names: readonly string[]) => names.map((name) => `${type} ${name}`);
const ENEMIES = ['rat', 'gunner', 'brick'];

// Si al grabarlas de nuevo faltara algo de esto, dejarían de cuidarlo sin que nadie lo note.
it.each([
  {
    file: 'chrome-tirar-y-comer.json',
    has: 'las tres armas, que se tiran y se agarran del piso, y piezas que se comen',
    wanted: [
      ...['weaponFired', 'weaponThrown', 'weaponExploded', 'weaponPicked'].flatMap((type) =>
        everyOne(type, CHASSIS_NAMES),
      ),
      ...['pieceEaten', 'playerDown'],
    ],
  },
  {
    file: 'chrome-tres-enemigos.json',
    has: 'críticos y bajas de los tres enemigos, escudos, los dos charcos, vida y toda la Streak',
    wanted: [
      ...['critical', 'enemyKilled'].flatMap((type) => everyOne(type, ENEMIES)),
      ...['puddleLeft', 'playerScalded'].flatMap((type) => everyOne(type, ['acid', 'lava'])),
      ...everyOne('streakRaised', ['x1', 'x2', 'x3']),
      ...['enemyFired', 'shieldHit', 'healthPicked', 'streakCut', 'coverBroken', 'explosion'],
    ],
  },
  {
    file: 'chrome-cinta-y-prensa.json',
    has: 'una prensa que les pega a enemigos y a jugadores, y la sala que vuelve a empezar',
    wanted: ['press damageDealt', 'press playerHit', 'press nobody', 'roomRestarted'],
  },
])(
  '$file tiene $has',
  ({ file, wanted }) => {
    expect(whatHappensIn(file)).toEqual(expect.arrayContaining(wanted));
  },
  TIMEOUT_MS,
);
