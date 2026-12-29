import { expect, it } from 'vitest';
import type { EnemyContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import { createSimulation } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { ratAt } from '../test-shooter';
import { contentOf } from './enemy-kind';

const rat = contentOf({ kind: 'rat' }, testContent);
const { health, bodyRadius, body, runSpeed, blastPush, puddle, weaponDrop, healthDrop, hop } = rat;
/** Sin ningún comportamiento optativo: ni lastima al tocar, ni se lo aplasta. */
const plain = {
  health,
  bodyRadius,
  body,
  runSpeed,
  blastPush,
  puddle,
  weaponDrop,
  healthDrop,
  hop,
};

/** Un jugador en (300, 180) y un enemigo de cada uno de esos tipos. */
function meet(kinds: Record<string, EnemyContent>, places: Record<string, number>) {
  const content = { ...testContent, enemies: { ...testContent.enemies, kinds } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 300, y: 180 };
  state.enemies.alive = Object.entries(places).map(([kind, x], id) => ({ ...ratAt(id, x), kind }));
  const step = (ticks: number) =>
    Array.from({ length: ticks }, () => stepSimulation(state, [], content)).flat();
  return { state, player, step };
}

it('el que no lastima al tocar puede estar encima', () => {
  const { player, step } = meet({ plain }, { plain: 306 });
  expect(step(60)).toEqual([]);
  expect(player.health).toBe(100);
});

it('cada uno saca lo que dice su tipo', () => {
  const { player, step } = meet({ strong: { ...rat, touch: { damage: 35 } } }, { strong: 306 });
  step(1);
  expect(player.health).toBe(65);
});

it('caerle encima mata solo al que se puede aplastar', () => {
  const { state, player, step } = meet({ rat, plain }, { rat: 296, plain: 304 });
  player.height = 30;
  player.motion = { type: 'falling', ticks: 0, from: 30 };
  player.safeTicks = 1000;
  expect(step(30)).toMatchObject([
    { type: 'enemyKilled', kind: 'rat', cause: 'crushed' },
    { type: 'streakRaised' },
  ]);
  expect(state.enemies.alive.map(({ kind }) => kind)).toEqual(['plain']);
});

it('cada uno corre a su velocidad y ocupa lo suyo', () => {
  const slow = { ...rat, runSpeed: 60, blastPush: 24, bodyRadius: 16 };
  const { state, step } = meet({ rat, slow }, { rat: 100, slow: 500 });
  step(60);
  expect(state.enemies.alive[0]?.position.x).toBeCloseTo(220, 6);
  expect(state.enemies.alive[1]?.position.x).toBeCloseTo(440, 6);
  step(300);
  // Queda más lejos del jugador, porque es más grande: 16 + 8 - 4.
  expect(Math.abs((state.enemies.alive[1]?.position.x ?? 0) - 300)).toBeGreaterThanOrEqual(19);
});

it('un tipo que no existe es un error, y no un enemigo sin números', () => {
  expect(() => contentOf({ kind: 'dragon' }, testContent)).toThrow('dragon');
});
