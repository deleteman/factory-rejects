import { describe, expect, it } from 'vitest';
import type { GameContent } from '../../content/schemas';
import { testContent } from '../../content/test-content';
import type { Vector } from '../../math/vector';
import type { PlayerId } from '../commands';
import { createSimulation } from '../simulation-state';
import { stepSimulation } from '../step-simulation';
import { enemiesIn } from './waves';

const { rat } = testContent.enemies.kinds;
if (!rat) throw new Error('Falta la Rat');
const DELAY = 90;
const RATS = { rat: { from: 1, count: 6, growth: 1, most: 14 } };

function game({
  players = 1,
  waves = {},
  enemySpawns = testContent.room.enemySpawns,
}: { players?: number; waves?: Partial<GameContent['waves']>; enemySpawns?: Vector[] } = {}) {
  // Quietas, para saber de dónde salieron.
  const still = { ...rat, touch: undefined, runSpeed: 1e-9 } as typeof rat & object;
  const content: GameContent = {
    ...testContent,
    enemies: { kinds: { rat: still, gunner: still } },
    waves: { ...testContent.waves, kinds: RATS, ...waves },
    room: { ...testContent.room, enemySpawns },
  };
  const state = createSimulation(1);
  const ids = Array.from({ length: players }, (_, id) => id as PlayerId);
  stepSimulation(
    state,
    ids.map((playerId) => ({ type: 'join', playerId })),
    content,
  );
  const step = (ticks = 1) =>
    Array.from({ length: ticks }, () => stepSimulation(state, [], content)).flat();
  return { state, step };
}

describe('cuándo entra una oleada', () => {
  it('la primera, un momento después de que hay alguien, y avisa cuál es', () => {
    const { state, step } = game();
    expect(step(DELAY - 2)).toEqual([]);
    expect(state.enemies.alive).toEqual([]);
    expect(step()).toEqual([{ type: 'waveEntered', wave: 1 }]);
    expect(state.enemies.alive).toHaveLength(6);
  });

  it('la próxima, cuando quedan 2 enemigos o menos, y se suma a los que quedan', () => {
    const { state, step } = game();
    step(DELAY);
    state.enemies.alive.length = 3;
    expect(step(DELAY * 3)).toEqual([]);
    state.enemies.alive.length = 2;
    expect(step(DELAY - 1)).toEqual([]);
    expect(step()).toEqual([{ type: 'waveEntered', wave: 2 }]);
    expect(state.enemies.alive).toHaveLength(2 + 7);
    expect(new Set(state.enemies.alive.map(({ id }) => id)).size).toBe(9);
  });

  it.each([
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
  ])(
    'con %d jugadores entra cuando quedan %d: el límite crece igual que la oleada',
    (players, left) => {
      const { state, step } = game({ players });
      step(DELAY);
      state.enemies.alive.length = left + 1;
      expect(step(DELAY * 2)).toEqual([]);
      state.enemies.alive.length = left;
      expect(step(DELAY)).toEqual([{ type: 'waveEntered', wave: 2 }]);
    },
  );

  it('sin nadie en pie no entra ninguna, y al volver a empezar la sala es la primera', () => {
    const { state, step } = game();
    step(DELAY);
    state.enemies.wave = 7;
    const [player] = state.players;
    if (player) player.health = 0;
    expect(step(DELAY).map(({ type }) => type)).toEqual(['roomRestarted']);
    expect(step(DELAY)).toEqual([{ type: 'waveEntered', wave: 1 }]);
  });

  it('con todos los tipos en cero no viene nadie', () => {
    const kinds = { rat: { ...RATS.rat, most: 0 } };
    const { state, step } = game({ waves: { kinds } });
    expect(step(DELAY * 4)).toEqual([]);
    expect(state.enemies.wave).toBe(0);
  });
});

describe('de dónde salen', () => {
  const enemySpawns = [
    { x: 140, y: 180 },
    { x: 600, y: 60 },
    { x: 300, y: 180 },
    { x: 600, y: 300 },
  ];

  it('se reparten entre los puntos más lejanos, cada uno en un lugar distinto', () => {
    const { state, step } = game({ waves: { points: 2 }, enemySpawns });
    step(DELAY);
    const places = state.enemies.alive.map(({ position }) => position);
    const near = (y: number) =>
      places.filter((at) => Math.abs(at.x - 600) <= 40 && Math.abs(at.y - y) <= 40);
    expect([near(60).length, near(300).length]).toEqual([3, 3]);
    expect(new Set(places.map(({ x }) => x)).size).toBe(6);
  });

  it('con más lugares que puntos en la sala, los usa todos', () => {
    const { state, step } = game({ waves: { points: 9 }, enemySpawns: enemySpawns.slice(0, 2) });
    step(DELAY);
    expect(state.enemies.alive.filter(({ position }) => position.x < 200)).toHaveLength(3);
  });
});

describe('cuántos vienen', () => {
  const waves = {
    ...testContent.waves,
    kinds: { ...RATS, brick: { from: 3, count: 1, growth: 0.25, most: 2 } },
  };
  const count = (wave: number, players = 1) => enemiesIn(wave, players, { waves });

  it('suben de a poco, y cada tipo entra en su oleada', () => {
    expect(count(1)).toEqual({ rat: 6, brick: 0 });
    expect(count(2)).toEqual({ rat: 7, brick: 0 });
    expect(count(3)).toEqual({ rat: 8, brick: 1 });
    expect(count(7)).toEqual({ rat: 12, brick: 2 });
  });

  it('no terminan nunca, pero tienen un tope', () => {
    expect(count(1000)).toEqual({ rat: 14, brick: 2 });
  });

  it('cada jugador que se suma trae la mitad más', () => {
    const rats = [1, 2, 3, 4].map((players) => count(1, players).rat);
    expect(rats).toEqual([6, 9, 12, 15]);
  });
});
