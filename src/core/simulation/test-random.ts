import type { Build } from '../chain/chain';
import { testContent } from '../content/test-content';
import { nextRandom, pickRandom, type RandomState } from '../random/random';
import type { EnemyState } from './simulation-state';
import { ratAt } from './test-shooter';

/** Más que las 6 que entran hoy en una build: el taller va a sumar otro slot. */
const LONGEST = 10;

const names = Object.keys(testContent.pieces);
/** La mitad sale de acá: con pocos Double casi ninguna llega al tope. */
const broken = [...names, ...Array.from({ length: names.length }, () => 'double')];

const pieceAt = (x: number, y: number, explosive = false) => ({
  ...{ sprite: 'pieza', x: x + 15, y: y + 30 },
  footprint: { x, y, width: 30, height: 30 },
  ...(explosive && { explosive: true as const }),
});
/** Con de todo para chocar: paredes, una plataforma, cajas y dos barriles rojos juntos. */
export const crowdedRoom = {
  walls: [pieceAt(300, 40), pieceAt(300, 290)],
  covers: [pieceAt(200, 100), pieceAt(420, 150, true), pieceAt(452, 150, true)],
  platforms: { height: 24, cells: [], areas: [{ x: 500, y: 220, width: 96, height: 72 }] },
};

export function randomBuild(random: RandomState): Build {
  const length = Math.floor(nextRandom(random) * (LONGEST + 1));
  const pieces = pickRandom(random, [names, broken]);
  const chain = Array.from({ length }, () => pickRandom(random, pieces));
  return { slots: chain.slice(0, 3), weapon: chain.slice(3) };
}

/** Quietas y repartidas por la sala, con vidas muy distintas. */
export function randomRats(random: RandomState): EnemyState[] {
  return Array.from({ length: 12 }, (_rat, id) => ({
    ...ratAt(id, 0, pickRandom(random, [5, 20, 60, 1000])),
    position: { x: 20 + nextRandom(random) * 600, y: 20 + nextRandom(random) * 320 },
  }));
}
