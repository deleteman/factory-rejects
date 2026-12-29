import { expect, it } from 'vitest';
import { MAX_EXECUTIONS, type Build } from '../../chain/chain';
import { CHASSIS_NAMES } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import { createRandom, nextRandom, pickRandom, type RandomState } from '../../random/random';
import { advanceFuses } from '../barrels';
import { standingRoom } from '../covers';
import type { SimulationEvent } from '../events';
import { advanceCorrosion } from '../enemies/corrosion';
import { advanceBullets, MAX_BULLETS } from '../shooting';
import { crowdedRoom, randomBuild, randomRats } from '../test-random';
import { shooter } from '../test-shooter';
import { advanceKeptPieces } from './keep-piece';
import { advanceThrown, throwWeapon } from './throw';

// En tandas, para que una máquina ocupada no se pase del tiempo. Siguen la misma secuencia.
const BATCHES = [1, 2, 3, 4];
const THROWS_PER_BATCH = 500;
// Muchísimo más de lo que puede volar un tiro: si no terminó para entonces, no termina.
const MAX_TICKS = 60 * 120;
const TIMEOUT_MS = 30_000;

/** Un arma tirada, desde que sale de la mano hasta que no queda nada volando, con las Rats quietas. */
function playThrow(build: Build, random: RandomState) {
  const content = { ...testContent, room: { ...testContent.room, ...crowdedRoom } };
  const { state, player } = shooter({}, crowdedRoom);
  const angle = nextRandom(random) * 2 * Math.PI;
  player.facing = { x: Math.cos(angle), y: Math.sin(angle) };
  player.position = { x: 40 + nextRandom(random) * 560, y: 80 + nextRandom(random) * 200 };
  player.slots = [0, 1, 2].map((slot) => build.slots[slot] ?? null);
  state.enemies.alive = randomRats(random);
  const chassis = pickRandom(random, CHASSIS_NAMES);
  const shots = Math.floor(nextRandom(random) * (content.chassis[chassis].shots + 1));
  const marked = build.weapon.length > 0 ? 0 : null;
  const weapon = { pieces: [...build.weapon], shots, cooldown: 0, marked };
  throwWeapon(state, { player, chassis, weapon }, content);

  /** Los tiros de cada ejecución. */
  const seen = new Map<number, Set<object>>();
  const events: SimulationEvent[] = [];
  let ticks = 0;
  let mostBullets = 0;
  const pending = () => state.thrown.length + state.shots.active.length + state.keptPieces.length;
  while (pending() > 0 && ticks < MAX_TICKS) {
    // Aparte: las explosiones de los barriles no son de la cadena.
    advanceFuses(state, content);
    events.push(...advanceCorrosion(state, content), ...advanceBullets(state, content));
    events.push(...advanceKeptPieces(state, content));
    events.push(...advanceThrown(state, { ...content, room: standingRoom(state, content.room) }));
    for (const bullet of state.bullets) {
      seen.set(bullet.shot, (seen.get(bullet.shot) ?? new Set()).add(bullet));
    }
    mostBullets = Math.max(mostBullets, state.bullets.length);
    ticks++;
  }
  expect(mostBullets).toBeLessThanOrEqual(MAX_BULLETS);
  const blasts = events.filter(({ type }) => type === 'explosion').length;
  const perExecution = [...seen.values()].map(({ size }) => size);
  return { state, player, events, ticks, blasts, perExecution };
}

const random = createRandom(2027);
let atTheLimit = 0;
let eaten = 0;

it.each(BATCHES)(
  `tanda %i: ${THROWS_PER_BATCH} armas tiradas al azar terminan, y ninguna ejecución saca más de ${MAX_EXECUTIONS}`,
  () => {
    for (let count = 0; count < THROWS_PER_BATCH; count++) {
      const build = randomBuild(random);
      const { state, player, events, ticks, blasts, perExecution } = playThrow(build, random);
      const chain = `[${build.slots.join(' ')}] [${build.weapon.join(' ')}]`;
      expect(ticks, chain).toBeLessThan(MAX_TICKS);
      const exploded = events.filter((event) => event.type === 'weaponExploded');
      expect(exploded, chain).toHaveLength(1);
      const executions = exploded[0]?.executions ?? 0;
      expect(executions, chain).toBeGreaterThanOrEqual(1);
      expect(executions, chain).toBeLessThanOrEqual(testContent.throwing.executions);
      expect(perExecution.length, chain).toBeLessThanOrEqual(executions);
      for (const fired of perExecution) expect(fired, chain).toBeLessThanOrEqual(MAX_EXECUTIONS);
      const fired = perExecution.reduce((sum, bullets) => sum + bullets, blasts);
      expect(fired, chain).toBeLessThanOrEqual(executions * MAX_EXECUTIONS);
      if (perExecution.includes(MAX_EXECUTIONS)) atTheLimit++;

      // La pieza marcada llega siempre, haya pasado lo que haya pasado con el arma.
      const [marked] = build.weapon;
      const bites = events.filter((event) => event.type === 'pieceEaten');
      expect(
        bites.map(({ piece }) => piece),
        chain,
      ).toEqual(marked === undefined ? [] : [marked]);
      if (marked !== undefined) expect(player.slots, chain).toContain(marked);
      eaten += bites.length;
      // Un número roto se guardaría como `null`.
      expect(JSON.stringify(state.enemies.alive), chain).not.toMatch(/"(x|y|health)":null/);
    }
  },
  TIMEOUT_MS,
);

it('entre todas, muchas llegan al tope y traen una pieza: si no, no lo estarían probando', () => {
  expect(atTheLimit).toBeGreaterThan(20);
  expect(eaten).toBeGreaterThan(500);
});
