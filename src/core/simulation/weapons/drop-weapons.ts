import { isExecuted } from '../../chain/chain';
import { CHASSIS_NAMES, type GameContent, type PieceChances } from '../../content/schemas';
import { nextRandom, pickRandom, type RandomState } from '../../random/random';
import { secondsToTicks } from '../../simulation-constants';
import { levelOf } from '../../streak/streak';
import { contentOf } from '../enemies/enemy-kind';
import type { SimulationEvent } from '../events';
import { standing } from '../health';
import type { FloorWeaponState, SimulationState } from '../simulation-state';
import { addFloorWeapon } from './floor-weapons';

type EnemyKilled = Extract<SimulationEvent, { type: 'enemyKilled' }>;

/** Cuántas armas seguras se pueden juntar mientras nadie mata a nadie. */
const MOST_OWED = 2;

/**
 * Pasada la espera, el próximo enemigo que muere suelta un arma: es la segura. Cada jugador en pie
 * hace correr la espera, así a cada uno le toca lo mismo. Los demás sueltan una según su tipo.
 */
export function dropWeapons(
  state: SimulationState,
  events: readonly SimulationEvent[],
  content: GameContent,
): void {
  const { floorWeapons } = state;
  const interval = secondsToTicks(content.floorWeapons.interval);
  const waited = floorWeapons.waitedTicks + standing(state.players).length;
  floorWeapons.waitedTicks = Math.min(waited, MOST_OWED * interval);
  for (const event of events) {
    if (event.type !== 'enemyKilled') continue;
    const owed = floorWeapons.waitedTicks >= interval;
    // Lo que pasó de más vale para la próxima: así no se atrasan.
    if (owed) floorWeapons.waitedTicks -= interval;
    if (!owed && !isLucky(state, event, content)) continue;
    addFloorWeapon(state, createFloorWeapon(state, event, content), content);
  }
}

function isLucky({ random }: SimulationState, killed: EnemyKilled, content: GameContent): boolean {
  const { weaponDrop } = contentOf(killed, content);
  return weaponDrop > 0 && nextRandom(random) < weaponDrop;
}

/** Las de la Streak más alta entre los que se llevaron la baja. Si no es de nadie, las de x1. */
function pieceChancesFor(
  { killers }: EnemyKilled,
  { players }: SimulationState,
  content: GameContent,
): PieceChances {
  const kills = players.flatMap(({ id, streak }) => (killers.includes(id) ? [streak.kills] : []));
  const level = levelOf(Math.max(0, ...kills), content) ?? 'x1';
  return content.streak.levels[level].pieces;
}

function createFloorWeapon(
  state: SimulationState,
  killed: EnemyKilled,
  content: GameContent,
): Omit<FloorWeaponState, 'id'> {
  const { random } = state;
  const { launch, spread } = content.floorWeapons.fall;
  const sideways = () => (nextRandom(random) * 2 - 1) * spread;
  const chassis = pickRandom(random, CHASSIS_NAMES);
  const count = pieceCount(random, pieceChancesFor(killed, state, content));
  return {
    chassis,
    pieces: randomPieces(random, count, content),
    shots: content.chassis[chassis].shots,
    position: { ...killed.position },
    height: killed.height,
    velocity: { x: sideways(), y: sideways() },
    rise: launch,
    landed: false,
    basicOf: null,
  };
}

/** Piezas cualquiera, en cualquier orden. Si no salió ningún proyectil, una se cambia por uno. */
function randomPieces(
  random: RandomState,
  count: number,
  { pieces }: Pick<GameContent, 'pieces'>,
): string[] {
  const names = Object.keys(pieces);
  const executed = Object.entries(pieces).flatMap(([name, piece]) =>
    isExecuted(piece) ? [name] : [],
  );
  const chosen = Array.from({ length: count }, () => pickRandom(random, names));
  if (chosen.some((name) => executed.includes(name))) return chosen;
  chosen[Math.floor(nextRandom(random) * chosen.length)] = pickRandom(random, executed);
  return chosen;
}

function pieceCount(random: RandomState, { one, two, three }: PieceChances): number {
  const roll = nextRandom(random) * (one + two + three);
  if (roll < one) return 1;
  return roll < one + two ? 2 : 3;
}
