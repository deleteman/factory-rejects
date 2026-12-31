import { expect } from 'vitest';
import type { GameContent } from '../content/schemas';
import { frameGroup, SCREEN } from '../framing/frame-group';
import type { Vector } from '../math/vector';
import { createRandom, nextRandom, pickRandom, type RandomState } from '../random/random';
import { checksumOf } from '../replay/checksum';
import type { PlayerId, SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { standing } from './health';
import { MAX_BULLETS } from './shooting';
import { createSimulation, type SimulationState } from './simulation-state';
import { stepSimulation } from './step-simulation';
import { crowdedContent, randomBuild } from './test-random';
import { createWeapons } from './weapons/weapons';

const TICKS = 60 * 12;
const PLAYERS: readonly PlayerId[] = [0, 1, 2, 3];
const HEALTH = 400;

const { room, enemies, waves, chassis } = crowdedContent;
/** Con todo a la vez: los tres enemigos desde el principio, críticos, vida, charcos, una cinta y una prensa. */
export const fightContent: GameContent = {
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

/**
 * La misma, en una sala más grande que la pantalla: ahí el grupo se puede separar de más. Aguantan
 * poco, para que caer y volver se cruce con irse y sumarse.
 */
export const wideContent: GameContent = {
  ...fightContent,
  players: { ...fightContent.players, health: 30 },
  // Por tres lados y encimadas: en una sala grande, si no, tardan en llegar.
  waves: { ...fightContent.waves, points: 3, enterWith: 6 },
  room: {
    ...{ ...fightContent.room, width: 1000, height: 600 },
    enemySpawns: [...fightContent.room.enemySpawns, { x: 600, y: 420 }, { x: 100, y: 420 }],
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

/** A veces alguien se va en vez de jugar, y el que no está casi siempre quiere entrar. */
function comeOrGo(
  random: RandomState,
  playerId: PlayerId,
  { players }: SimulationState,
): SimulationCommand {
  if (!players.some(({ id }) => id === playerId)) return { type: 'join', playerId };
  return nextRandom(random) < 0.08 ? { type: 'leave', playerId } : randomControl(random, playerId);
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

/** Cada uno está una sola vez: jugando, o con su lugar guardado. */
function areAllDifferent({ players, away }: SimulationState): boolean {
  const ids = [...players, ...away].map(({ id }) => id);
  return new Set(ids).size === ids.length;
}

function areAllOnScreen(state: SimulationState, { room: size }: GameContent): boolean {
  const places = standing(state.players).map(({ position }) => position);
  if (places.length === 0) return true;
  const corner = frameGroup(places, { screen: SCREEN, room: size });
  return places.every(
    ({ x, y }) =>
      x >= corner.x &&
      x <= corner.x + SCREEN.width &&
      y >= corner.y &&
      y <= corner.y + SCREEN.height,
  );
}

function brokenRules(state: SimulationState, content: GameContent): string[] {
  const { players, room: size } = content;
  const inside = ({ x, y }: Vector) => x >= 0 && x <= size.width && y >= 0 && y <= size.height;
  const rules: [string, boolean][] = [
    ['más tiros que el tope', state.bullets.length <= MAX_BULLETS],
    ['más charcos que el tope', state.puddles.active.length <= content.puddles.limit],
    [
      'un jugador con vida imposible',
      state.players.every((p) => p.health >= 0 && p.health <= players.health),
    ],
    ['un enemigo muerto en la lista', state.enemies.alive.every(({ health }) => health > 0)],
    ['un jugador fuera de la sala', state.players.every((p) => inside(p.position))],
    ['un jugador repetido', areAllDifferent(state)],
    ['un jugador en pie fuera de la pantalla', areAllOnScreen(state, content)],
    ['un enemigo fuera de la sala', state.enemies.alive.every((e) => inside(e.position))],
  ];
  return rules.flatMap(([name, holds]) => (holds ? [] : [name]));
}

interface Fight {
  content: GameContent;
  /** Si entran y salen en plena pelea. */
  comesAndGoes: boolean;
  count?: (type: string) => void;
}

/** Cuatro jugadores que hacen cualquier cosa. Avisa cada cosa que pasa, y devuelve cómo terminó. */
export function playFight(seed: number, { content, comesAndGoes, count }: Fight): number {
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
    if (tick % 15 === 0) {
      commands = PLAYERS.map((playerId) =>
        comesAndGoes ? comeOrGo(random, playerId, state) : randomControl(random, playerId),
      );
    }
    const before = new Map(state.enemies.alive.map(({ id, health }) => [id, health]));
    const events = stepSimulation(state, commands, content);
    // Juntas en una sola comparación: son cientos de miles, y una por una tardan mucho más.
    const broken = [...hiddenDamage(before, events, state), ...brokenRules(state, content)];
    if (broken.length > 0) expect(broken, `semilla ${seed}, paso ${tick}`).toEqual([]);
    for (const event of events) {
      count?.(event.type);
      if (event.type === 'damageDealt' && event.critical) count?.('critical');
    }
  }
  // Un número roto se guardaría como `null`.
  expect(JSON.stringify(state)).not.toMatch(/"(x|y|health|height|damage|rise)":null/);
  return checksumOf(state);
}
