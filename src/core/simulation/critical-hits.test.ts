import { describe, expect, it } from 'vitest';
import type { GameContent } from '../content/schemas';
import { testContent } from '../content/test-content';
import type { SimulationCommand } from './commands';
import { damageEnemy } from './enemies/enemy-damage';
import type { SimulationEvent } from './events';
import { createSimulation } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { arm, ratAt, RIGHT, STILL } from './test-shooter';

type DamageDealt = Extract<SimulationEvent, { type: 'damageDealt' }>;
const isDamage = (event: SimulationEvent): event is DamageDealt => event.type === 'damageDealt';

/** Con esa chance en la Pistol. Las demás quedan en cero. */
const withChance = (critChance: number): GameContent => ({
  ...testContent,
  chassis: { ...testContent.chassis, pistol: { ...testContent.chassis.pistol, critChance } },
});

interface Play {
  content: GameContent;
  seed: number;
  throwIt: boolean;
  ticks: number;
  /** La de cada Rat, cuántas hay y dónde está la primera. */
  health: number;
  rats: number;
  at: number;
}
const DEFAULTS: Play = {
  ...{ content: withChance(1), seed: 1, throwIt: false, ticks: 40 },
  ...{ health: 100_000, rats: 1, at: 180 },
};

/** Un jugador en (100, 180) dispara o tira su arma una vez. Devuelve cada daño que se hizo. */
function play(weapon: string[], options: Partial<Play> = {}) {
  const { content, seed, throwIt, ticks, health, rats, at } = { ...DEFAULTS, ...options };
  const state = createSimulation(seed);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  arm(player, { weapon });
  state.enemies.alive = Array.from({ length: rats }, (_rat, id) => ratAt(id, at + id, health));
  const dealt: DamageDealt[] = [];
  for (let tick = 0; tick < ticks; tick++) {
    const first = tick === 0;
    const command: SimulationCommand = {
      ...{ type: 'control', playerId: 0, move: STILL, aim: RIGHT, jump: false, swap: null },
      ...{ shoot: first && !throwIt, throw: first && throwIt, replace: false, mark: false },
    };
    // La Rat persigue y toca: que nadie se muera no cambia lo que se mide.
    player.health = 100;
    dealt.push(...stepSimulation(state, [command], content).filter(isDamage));
  }
  return { state, dealt };
}

describe('el golpe crítico', () => {
  it('pega el doble, y avisa cuánto, a quién y de quién', () => {
    const { state, dealt } = play(['nail']);
    expect(dealt).toMatchObject([
      { playerId: 0, enemy: 0, kind: 'rat', damage: 20, critical: true, height: 0 },
    ]);
    expect(state.enemies.alive[0]?.health).toBe(100_000 - 20);
  });

  it('sin chance, pega lo de siempre y no gasta azar', () => {
    const { state, dealt } = play(['nail'], { content: withChance(0) });
    expect(dealt).toMatchObject([{ damage: 10, critical: false }]);
    expect(state.random).toEqual(createSimulation(1).random);
  });

  it('puede matar a quien sobreviviría a un golpe normal', () => {
    const { state, dealt } = play(['nail'], { health: 20 });
    expect(dealt).toMatchObject([{ damage: 20 }]);
    expect(state.enemies.alive).toEqual([]);
  });

  it('se sortea en cada golpe, a cada enemigo', () => {
    const criticals = Array.from({ length: 30 }, (_run, seed) => {
      const { dealt } = play(['lava', 'onHit', 'blast'], {
        content: withChance(0.5),
        seed,
        rats: 3,
      });
      return dealt.filter(({ critical }) => critical).length / dealt.length;
    });
    expect(criticals.some((share) => share > 0 && share < 1)).toBe(true);
  });

  it('sale tan seguido como dice la chance', () => {
    const state = createSimulation(1);
    const enemy = ratAt(0, 0, 1e9);
    state.enemies.alive = [enemy];
    const by = { playerId: 0, critChance: 0.1, ignoresShields: false } as const;
    const blow = { damage: 1, push: null, by, from: null, puddle: null };
    const hits = 20_000;
    for (let hit = 0; hit < hits; hit++) damageEnemy(state, enemy, blow, testContent);
    // Cada crítico saca uno de más.
    const share = (1e9 - enemy.health) / hits - 1;
    expect(share).toBeGreaterThan(0.09);
    expect(share).toBeLessThan(0.11);
  });

  it('con la misma semilla, salen los mismos', () => {
    const run = () => play(['saw', 'onHit', 'blast'], { content: withChance(0.5), seed: 7 });
    expect(run()).toEqual(run());
  });
});

describe('vale para todo lo que sale de la cadena', () => {
  it.each([
    ['un Blast solo', ['blast'], 15],
    ['un clavo con Giant', ['giant', 'nail'], 15],
  ])('%s', (_name, weapon, normal) => {
    const { dealt } = play(weapon, { at: 150 });
    expect(dealt).toMatchObject([{ damage: 2 * normal, critical: true }]);
  });

  it('lo que sale con On Hit', () => {
    const { dealt } = play(['nail', 'onHit', 'blast'], { ticks: 12 });
    expect(dealt.map(({ damage }) => damage)).toEqual([20, 30]);
  });

  it('un arma tirada, con la chance de su chasis', () => {
    const thrown = play(['nail'], { throwIt: true });
    const normal = play(['nail'], { throwIt: true, content: withChance(0) });
    expect(thrown.dealt.length).toBeGreaterThan(0);
    expect(thrown.dealt[0]?.damage).toBe(2 * (normal.dealt[0]?.damage ?? 0));
    expect(thrown.dealt.every(({ critical }) => critical)).toBe(true);
  });
});

it('el ácido pega crítico al llegar, pero no en lo que saca por segundo', () => {
  const { dealt } = play(['acid'], { ticks: 200 });
  expect(dealt.map(({ damage, critical }) => ({ damage, critical }))).toEqual([
    { damage: 10, critical: true },
    ...Array.from({ length: 3 }, () => ({ damage: 5, critical: false })),
  ]);
  expect(dealt.every(({ playerId }) => playerId === 0)).toBe(true);
});

it('un barril nunca pega crítico, y su daño no es de nadie', () => {
  const footprint = { x: 165, y: 165, width: 30, height: 30 };
  const barrel = { sprite: 'barril', x: 180, y: 195, footprint, explosive: true as const };
  const content = withChance(1);
  const room = { ...content.room, covers: [barrel] };
  const state = createSimulation(1);
  state.enemies.alive = [ratAt(0, 215, 1000)];
  state.covers = [{ index: 0, health: 0, fuse: 1, litBy: null }];
  const dealt = stepSimulation(state, [], { ...content, room }).filter(isDamage);
  expect(dealt).toMatchObject([{ playerId: null, damage: 40, critical: false }]);
});

it('aplastar no tiene número: no es un daño', () => {
  const content = withChance(1);
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  Object.assign(player, { height: 10, motion: { type: 'falling', ticks: 10, from: 24 } });
  state.enemies.alive = [{ ...ratAt(0, 0), position: { ...player.position } }];
  const events = [1, 2, 3, 4].flatMap(() => stepSimulation(state, [], content));
  expect(events).toContainEqual(expect.objectContaining({ type: 'enemyKilled', cause: 'crushed' }));
  expect(events.filter(isDamage)).toEqual([]);
});
