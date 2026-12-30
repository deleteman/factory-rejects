import { expect, it } from 'vitest';
import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import { createRandom, nextRandom, pickRandom, type RandomState } from '../random/random';
import { checksumOf } from '../replay/checksum';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { MAX_BULLETS } from './shooting';
import { createSimulation, type SimulationState } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { crowdedContent, randomBuild } from './test-random';
import { createWeapons } from './weapons/weapons';

// En tandas, para que una máquina ocupada no se pase del tiempo.
const BATCHES = [1, 2, 3, 4];
const FIGHTS_PER_BATCH = 12;
const TICKS = 60 * 12;
const TIMEOUT_MS = 30_000;
const PLAYERS: readonly PlayerId[] = [0, 1, 2, 3];
const HEALTH = 400;

const { room, enemies, waves, chassis } = crowdedContent;
/** Con todo a la vez: los tres enemigos desde el principio, críticos, vida, charcos, una cinta y una prensa. */
const content: GameContent = {
  ...crowdedContent,
  // Aguantan bastante: si cayeran enseguida, casi todo se jugaría con el arma del principio.
  players: {
    ...crowdedContent.players,
    health: HEALTH,
    // Las peleas son cortas: con la espera de verdad no volvería nadie.
    comeback: { ...crowdedContent.players.comeback, delay: 1, perFall: 0.5, most: 2 },
  },
  chassis: {
    pistol: { ...chassis.pistol, critChance: 0.2 },
    smg: { ...chassis.smg, critChance: 0.2 },
    cannon: { ...chassis.cannon, critChance: 0.2 },
  },
  waves: {
    ...waves,
    kinds: Object.fromEntries(
      Object.keys(enemies.kinds).map((kind) => [kind, { from: 1, count: 3, growth: 1, most: 6 }]),
    ),
  },
  room: {
    ...room,
    hazards: [
      { type: 'belt', area: { x: 60, y: 250, width: 200, height: 40 } },
      { type: 'press', area: { x: 110, y: 160, width: 68, height: 36 } },
    ],
  },
};

function randomWay(random: RandomState) {
  const angle = nextRandom(random) * 2 * Math.PI;
  const length = pickRandom(random, [0, 1, 1]);
  return { x: Math.cos(angle) * length, y: Math.sin(angle) * length };
}

function randomControl(random: RandomState, playerId: PlayerId): SimulationCommand {
  const chance = (share: number) => nextRandom(random) < share;
  return {
    ...{ type: 'control', playerId, move: randomWay(random), aim: randomWay(random) },
    ...{ jump: chance(0.2), shoot: chance(0.8), swap: chance(0.2) ? 'next' : null },
    ...{ throw: chance(0.05), replace: chance(0.1), mark: chance(0.2) },
  };
}

/** Lo que perdió cada enemigo tiene que ser justo lo que se avisó: ni un escudo ni un charco sacan vida a escondidas. */
function hiddenDamage(
  before: ReadonlyMap<number, number>,
  events: readonly SimulationEvent[],
  state: SimulationState,
): string[] {
  const expected = new Map(before);
  for (const event of events) {
    if (event.type === 'enemyKilled') expected.set(event.enemy, 0);
    if (event.type !== 'damageDealt') continue;
    expected.set(event.enemy, (expected.get(event.enemy) ?? 0) - event.damage);
  }
  return state.enemies.alive
    .filter(
      ({ id, health }) => before.has(id) && !(Math.abs(health - (expected.get(id) ?? 0)) < 1e-6),
    )
    .map(({ id, kind }) => `la vida de ${kind} ${id} no es la que se avisó`);
}

function brokenRules(state: SimulationState): string[] {
  const inside = ({ x, y }: Vector) => x >= 0 && x <= room.width && y >= 0 && y <= room.height;
  const rules: [string, boolean][] = [
    ['más tiros que el tope', state.bullets.length <= MAX_BULLETS],
    ['más charcos que el tope', state.puddles.active.length <= content.puddles.limit],
    [
      'un jugador con vida imposible',
      state.players.every((p) => p.health >= 0 && p.health <= HEALTH),
    ],
    ['un enemigo muerto en la lista', state.enemies.alive.every(({ health }) => health > 0)],
    ['un jugador fuera de la sala', state.players.every((p) => inside(p.position))],
    ['un enemigo fuera de la sala', state.enemies.alive.every((e) => inside(e.position))],
  ];
  return rules.flatMap(([name, holds]) => (holds ? [] : [name]));
}

/** Cuatro jugadores que hacen cualquier cosa. Devuelve cuántas veces pasó cada cosa, y cómo terminó. */
function playFight(seed: number, count: (type: string) => void): number {
  const random = createRandom(seed);
  const state = createSimulation(seed);
  stepSimulation(
    state,
    PLAYERS.map((playerId) => ({ type: 'join', playerId })),
    content,
  );
  for (const player of state.players) {
    const { slots, weapon } = randomBuild(random);
    const weapons = { pistol: [...weapon], smg: weapon.toReversed(), cannon: null };
    const filled = PLAYERS.slice(0, 3).map((slot) => slots[slot] ?? null);
    Object.assign(player, createWeapons({ slots: filled, weapons }, content));
  }
  // Uno arranca casi sin vida: cae enseguida, y vuelve en plena pelea.
  const [weak] = state.players;
  if (weak) weak.health = 10;
  let commands: SimulationCommand[] = [];
  for (let tick = 0; tick < TICKS; tick++) {
    if (tick % 15 === 0) commands = PLAYERS.map((playerId) => randomControl(random, playerId));
    const before = new Map(state.enemies.alive.map(({ id, health }) => [id, health]));
    const events = stepSimulation(state, commands, content);
    // Juntas en una sola comparación: son cientos de miles, y una por una tardan mucho más.
    const broken = [...hiddenDamage(before, events, state), ...brokenRules(state)];
    if (broken.length > 0) expect(broken, `semilla ${seed}, paso ${tick}`).toEqual([]);
    for (const event of events) {
      count(event.type);
      if (event.type === 'damageDealt' && event.critical) count('critical');
    }
  }
  // Un número roto se guardaría como `null`.
  expect(JSON.stringify(state)).not.toMatch(/"(x|y|health|height|damage|rise)":null/);
  return checksumOf(state);
}

const seen = new Map<string, number>();

it.each(BATCHES)(
  `tanda %i: ${FIGHTS_PER_BATCH} peleas al azar con escudos, charcos y peligros no rompen nada`,
  (batch) => {
    for (let fight = 0; fight < FIGHTS_PER_BATCH; fight++) {
      const seed = batch * 1000 + fight;
      playFight(seed, (type) => seen.set(type, (seen.get(type) ?? 0) + 1));
    }
  },
  TIMEOUT_MS,
);

it(
  'con la misma semilla, una pelea sale siempre igual',
  () => {
    for (const seed of [1, 2, 3]) {
      const first = playFight(seed, () => undefined);
      expect(playFight(seed, () => undefined)).toBe(first);
    }
  },
  TIMEOUT_MS,
);

it('entre todas pasa de todo: si no, no lo estarían probando', () => {
  const wanted = [
    ...['shieldHit', 'puddleLeft', 'playerScalded', 'critical', 'enemyFired', 'pressFell'],
    ...['healthPicked', 'weaponExploded', 'coverBroken', 'streakRaised', 'streakCut'],
    'playerReturned',
  ];
  for (const type of wanted) expect(seen.get(type) ?? 0, type).toBeGreaterThan(20);
});
