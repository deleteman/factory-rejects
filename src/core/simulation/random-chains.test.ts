import { expect, it } from 'vitest';
import type { Build } from '../chain/chain';
import { MAX_EXECUTIONS } from '../chain/chain';
import { createRandom, nextRandom, type RandomState } from '../random/random';
import { advanceFuses } from './barrels';
import type { SimulationEvent } from './events';
import { advanceCorrosion } from './enemies/corrosion';
import { advanceBullets, MAX_BULLETS, shoot } from './shooting';
import { crowdedContent, crowdedRoom, randomBuild, randomEnemies } from './test-random';
import { shooter } from './test-shooter';

const CHAINS = 3000;
// Muchísimo más de lo que puede volar un tiro: si no terminó para entonces, no termina.
const MAX_TICKS = 60 * 120;
const TIMEOUT_MS = 120_000;

/** Un disparo entero, con los enemigos quietos. Devuelve cuántas cosas salieron, cuánto duró y cuántos golpes frenó un escudo. */
function playShot(build: Build, random: RandomState) {
  const content = crowdedContent;
  const { state, player } = shooter(build, crowdedRoom);
  const angle = nextRandom(random) * 2 * Math.PI;
  player.facing = { x: Math.cos(angle), y: Math.sin(angle) };
  state.enemies.alive = randomEnemies(random);
  const seen = new Set<object>();
  let explosions = 0;
  let hits = 0;
  let blocked = 0;
  const watch = (events: readonly SimulationEvent[]) => {
    for (const bullet of state.bullets) seen.add(bullet);
    explosions += events.filter(({ type }) => type === 'explosion').length;
    hits += events.filter(({ type }) => type === 'bulletHit').length;
    blocked += events.filter(({ type }) => type === 'shieldHit').length;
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
  const executed = seen.size + explosions;
  return { state, executed, fired: executed + hits, blocked, ticks };
}

it(
  `${CHAINS} cadenas al azar terminan, y ninguna saca más de ${MAX_EXECUTIONS}`,
  () => {
    const random = createRandom(2026);
    let atTheLimit = 0;
    let shielded = 0;
    for (let count = 0; count < CHAINS; count++) {
      const build = randomBuild(random);
      const { state, executed, fired, blocked, ticks } = playShot(build, random);
      const chain = [...build.slots, ...build.weapon].join(' ');
      expect(ticks, chain).toBeLessThan(MAX_TICKS);
      expect(fired, chain).toBeGreaterThan(0);
      expect(executed, chain).toBeLessThanOrEqual(MAX_EXECUTIONS);
      // Un número roto se guardaría como `null`.
      expect(JSON.stringify(state.enemies.alive), chain).not.toMatch(/"(x|y|health)":null/);
      if (executed === MAX_EXECUTIONS) atTheLimit++;
      if (blocked > 0) shielded++;
    }
    // Si casi ninguna llegara al tope o a un escudo, esto no lo estaría probando.
    expect(atTheLimit).toBeGreaterThan(20);
    expect(shielded).toBeGreaterThan(300);
  },
  TIMEOUT_MS,
);
