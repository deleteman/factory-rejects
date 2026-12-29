import { expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import { MAX_EXECUTIONS } from '../chain/chain';
import { testContent } from '../content/test-content';
import { createRandom, nextRandom, type RandomState } from '../random/random';
import { advanceFuses } from './barrels';
import type { SimulationEvent } from './events';
import { advanceCorrosion } from './rats/corrosion';
import { advanceBullets, MAX_BULLETS, shoot } from './shooting';
import { ratAt, shooter } from './test-shooter';

const CHAINS = 3000;
/** Más que las 6 que entran hoy en una build: el taller va a sumar otro slot. */
const LONGEST = 10;
// Muchísimo más de lo que puede volar un tiro: si no terminó para entonces, no termina.
const MAX_TICKS = 60 * 120;
const TIMEOUT_MS = 30_000;

const names = Object.keys(testContent.pieces);
/** La mitad sale de acá: con pocos Double casi ninguna llega al tope. */
const broken = [...names, ...Array.from({ length: names.length }, () => 'double')];

const pieceAt = (x: number, y: number, explosive = false) => ({
  ...{ sprite: 'pieza', x: x + 15, y: y + 30 },
  footprint: { x, y, width: 30, height: 30 },
  ...(explosive && { explosive: true as const }),
});
/** Con de todo para chocar: paredes, una plataforma, cajas y dos barriles rojos juntos. */
const room = {
  walls: [pieceAt(300, 40), pieceAt(300, 290)],
  covers: [pieceAt(200, 100), pieceAt(420, 150, true), pieceAt(452, 150, true)],
  platforms: { height: 24, cells: [], areas: [{ x: 500, y: 220, width: 96, height: 72 }] },
};

function pick<Item>(random: RandomState, items: readonly Item[]): Item {
  const item = items[Math.floor(nextRandom(random) * items.length)];
  if (item === undefined) throw new Error('No hay de dónde elegir');
  return item;
}

function randomBuild(random: RandomState): Build {
  const length = Math.floor(nextRandom(random) * (LONGEST + 1));
  const pieces = pick(random, [names, broken]);
  const chain = Array.from({ length }, () => pick(random, pieces));
  return { slots: chain.slice(0, 3), weapon: chain.slice(3) };
}

/** Un disparo entero, con las Rats quietas. Devuelve cuántas cosas salieron y cuánto duró. */
function playShot(build: Build, random: RandomState) {
  const content = { ...testContent, room: { ...testContent.room, ...room } };
  const { state, player } = shooter(build, room);
  const angle = nextRandom(random) * 2 * Math.PI;
  player.facing = { x: Math.cos(angle), y: Math.sin(angle) };
  state.rats.alive = Array.from({ length: 12 }, (_rat, id) => ({
    ...ratAt(id, 0, pick(random, [5, 20, 60, 1000])),
    position: { x: 20 + nextRandom(random) * 600, y: 20 + nextRandom(random) * 320 },
  }));
  const seen = new Set<object>();
  let explosions = 0;
  let hits = 0;
  const watch = (events: readonly SimulationEvent[]) => {
    for (const bullet of state.bullets) seen.add(bullet);
    explosions += events.filter(({ type }) => type === 'explosion').length;
    hits += events.filter(({ type }) => type === 'bulletHit').length;
    expect(state.bullets.length).toBeLessThanOrEqual(MAX_BULLETS);
  };
  watch(shoot(state, player, content));
  let ticks = 0;
  while (state.shots.active.length > 0 && ticks < MAX_TICKS) {
    // Aparte: las explosiones de los barriles no son de la cadena.
    advanceFuses(state, content);
    watch(advanceCorrosion(state, content));
    watch(advanceBullets(state, content));
    ticks++;
  }
  // Un tiro que pega apenas sale no llega a verse volando, pero sí su golpe.
  return { state, executed: seen.size + explosions, fired: seen.size + explosions + hits, ticks };
}

it(
  `${CHAINS} cadenas al azar terminan, y ninguna saca más de ${MAX_EXECUTIONS}`,
  () => {
    const random = createRandom(2026);
    let atTheLimit = 0;
    for (let count = 0; count < CHAINS; count++) {
      const build = randomBuild(random);
      const { state, executed, fired, ticks } = playShot(build, random);
      const chain = [...build.slots, ...build.weapon].join(' ');
      expect(ticks, chain).toBeLessThan(MAX_TICKS);
      expect(fired, chain).toBeGreaterThan(0);
      expect(executed, chain).toBeLessThanOrEqual(MAX_EXECUTIONS);
      // Un número roto se guardaría como `null`.
      expect(JSON.stringify(state.rats.alive), chain).not.toMatch(/"(x|y|health)":null/);
      if (executed === MAX_EXECUTIONS) atTheLimit++;
    }
    // Si casi ninguna llegara al tope, esto no lo estaría probando.
    expect(atTheLimit).toBeGreaterThan(20);
  },
  TIMEOUT_MS,
);
