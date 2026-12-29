import { isExecuted } from '../../chain/chain';
import { resolvePosition } from '../../collision/collision';
import { roomObstacles, supportHeight } from '../../collision/room-solids';
import { CHASSIS_NAMES, type GameContent } from '../../content/schemas';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom, pickRandom, type RandomState } from '../../random/random';
import { secondsToTicks, TICKS_PER_SECOND } from '../../simulation-constants';
import type { SimulationEvent } from '../events';
import { standing } from '../health';
import type { FloorWeaponState, PlayerState, SimulationState } from '../simulation-state';
import { throwWeapon } from './throw';
import { activeWeapon, readyWeapon } from './weapons';

type EnemyKilled = Extract<SimulationEvent, { type: 'enemyKilled' }>;

/** Un rebote más lento que esto, en píxeles por segundo, no se nota: se queda quieta. */
const RESTING_SPEED = 30;

/**
 * Provisorio, hasta que la fase 4 traiga el director: pasada la espera, el próximo enemigo que muere suelta
 * un arma. Cada jugador en pie hace correr la espera, así a cada uno le toca lo mismo.
 */
export function dropWeapons(
  state: SimulationState,
  events: readonly SimulationEvent[],
  content: GameContent,
): void {
  const { floorWeapons } = state;
  const { interval } = content.floorWeapons;
  floorWeapons.waitedTicks += standing(state.players).length;
  if (floorWeapons.waitedTicks < secondsToTicks(interval)) return;
  const killed = events.find((event): event is EnemyKilled => event.type === 'enemyKilled');
  if (!killed) return;
  floorWeapons.waitedTicks = 0;
  addFloorWeapon(state, createFloorWeapon(state, killed, content), content);
}

/** Si no entra, se va la más vieja. */
function addFloorWeapon(
  { floorWeapons }: SimulationState,
  weapon: Omit<FloorWeaponState, 'id'>,
  content: GameContent,
): void {
  const { lying, nextId } = floorWeapons;
  floorWeapons.nextId++;
  floorWeapons.lying = [...lying, { id: nextId, ...weapon }].slice(-content.floorWeapons.limit);
}

function createFloorWeapon(
  { random }: SimulationState,
  { position, height }: EnemyKilled,
  content: GameContent,
): Omit<FloorWeaponState, 'id'> {
  const { launch, spread } = content.floorWeapons.fall;
  const sideways = () => (nextRandom(random) * 2 - 1) * spread;
  const chassis = pickRandom(random, CHASSIS_NAMES);
  return {
    chassis,
    pieces: randomPieces(random, content),
    shots: content.chassis[chassis].shots,
    position: { ...position },
    height,
    velocity: { x: sideways(), y: sideways() },
    rise: launch,
    landed: false,
    basicOf: null,
  };
}

/** Piezas cualquiera, en cualquier orden. Si no salió ningún proyectil, una se cambia por uno. */
function randomPieces(
  random: RandomState,
  { pieces, floorWeapons }: Pick<GameContent, 'pieces' | 'floorWeapons'>,
): string[] {
  const names = Object.keys(pieces);
  const executed = Object.entries(pieces).flatMap(([name, piece]) =>
    isExecuted(piece) ? [name] : [],
  );
  const chosen = Array.from({ length: pieceCount(random, floorWeapons) }, () =>
    pickRandom(random, names),
  );
  if (chosen.some((name) => executed.includes(name))) return chosen;
  chosen[Math.floor(nextRandom(random) * chosen.length)] = pickRandom(random, executed);
  return chosen;
}

function pieceCount(
  random: RandomState,
  { pieceChances: { one, two, three } }: GameContent['floorWeapons'],
): number {
  const roll = nextRandom(random) * (one + two + three);
  if (roll < one) return 1;
  return roll < one + two ? 2 : 3;
}

/** Caen rebotando. Una quieta vuelve a caer si se rompe la caja que la sostenía. */
export function advanceFloorWeapons({ floorWeapons }: SimulationState, content: GameContent): void {
  const { gravity, bounciness } = content.floorWeapons.fall;
  const { bodyRadius: radius } = content.floorWeapons;
  for (const weapon of floorWeapons.lying) {
    const { position, velocity, height } = weapon;
    if (weapon.rise === 0 && supportHeight(content.room, position, { radius, height }) === height) {
      continue;
    }
    const wanted = {
      x: position.x + velocity.x / TICKS_PER_SECOND,
      y: position.y + velocity.y / TICKS_PER_SECOND,
    };
    weapon.position = resolvePosition(
      position,
      wanted,
      radius,
      roomObstacles(content.room, height),
    );
    const support = supportHeight(content.room, weapon.position, { radius, height });
    weapon.rise -= gravity / TICKS_PER_SECOND;
    weapon.height += weapon.rise / TICKS_PER_SECOND;
    if (weapon.rise > 0 || weapon.height > support) continue;
    weapon.height = support;
    weapon.landed = true;
    const rebound = -weapon.rise * bounciness;
    const rests = rebound < RESTING_SPEED;
    weapon.rise = rests ? 0 : rebound;
    weapon.velocity = rests
      ? { x: 0, y: 0 }
      : { x: velocity.x * bounciness, y: velocity.y * bounciness };
  }
}

/** Con pasar por encima alcanza, si no tiene ese chasis. Entre varios, se la lleva el más cercano. */
export function pickUpWeapons(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  for (const weapon of [...state.floorWeapons.lying]) {
    const player = pickerOf(weapon, state, content);
    if (player) events.push(take(state, player, weapon));
  }
  return events;
}

/** Pasa a la mano solo si no tenía ninguna, o si es la que reemplaza a la que usaba. */
function take(
  { floorWeapons }: SimulationState,
  player: PlayerState,
  weapon: FloorWeaponState,
): SimulationEvent {
  const { id, chassis, pieces, shots } = weapon;
  if (!activeWeapon(player)) player.active = chassis;
  player.weapons[chassis] = readyWeapon(pieces, shots);
  floorWeapons.lying = floorWeapons.lying.filter((other) => other !== weapon);
  return { type: 'weaponPicked', playerId: player.id, weapon: id, chassis };
}

/** La más cercana de un chasis que ya tiene va a su lugar, y la vieja sale volando. */
export function replaceWeapon(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  let chosen: FloorWeaponState | null = null;
  let nearest = Infinity;
  for (const weapon of state.floorWeapons.lying) {
    const distance = reachTo(weapon, player, content);
    if (!player.weapons[weapon.chassis] || distance >= nearest) continue;
    chosen = weapon;
    nearest = distance;
  }
  const old = chosen && player.weapons[chosen.chassis];
  if (!chosen || !old) return [];
  const { chassis } = chosen;
  const thrown = throwWeapon(state, { player, chassis, weapon: old }, content);
  return [thrown, take(state, player, chosen)];
}

/** A quien se queda sin ninguna arma le cae al lado una pistola básica. */
export function dropBasicPistols(state: SimulationState, content: GameContent): void {
  const { basic, bodyRadius, fall } = content.floorWeapons;
  const falling = Math.ceil(Math.sqrt((2 * basic.fallHeight) / fall.gravity) * TICKS_PER_SECOND);
  for (const player of standing(state.players)) {
    const armed = CHASSIS_NAMES.some((chassis) => player.weapons[chassis]);
    const waiting = state.floorWeapons.lying.some(({ basicOf }) => basicOf === player.id);
    player.unarmedTicks = armed || waiting ? 0 : player.unarmedTicks + 1;
    if (player.unarmedTicks === 0) continue;
    if (player.unarmedTicks < secondsToTicks(basic.delay) - falling) continue;
    player.unarmedTicks = 0;
    const side = player.facing.x < 0 ? -1 : 1;
    const obstacles = roomObstacles(content.room, player.height);
    let position = { ...player.position };
    // De a pasos cortos, para no aparecer del otro lado de una pared.
    for (let moved = 0; moved < basic.distance; moved += bodyRadius) {
      const wanted = { x: position.x + side * bodyRadius, y: position.y };
      position = resolvePosition(position, wanted, bodyRadius, obstacles);
    }
    addFloorWeapon(
      state,
      {
        ...{ chassis: 'pistol', pieces: [...basic.pieces], shots: basic.shots, position },
        ...{ height: player.height + basic.fallHeight, velocity: { x: 0, y: 0 }, rise: 0 },
        ...{ landed: false, basicOf: player.id },
      },
      content,
    );
  }
}

/** A cuánto le queda ese jugador, o `Infinity` si no la alcanza. */
function reachTo(
  { position, height, landed }: FloorWeaponState,
  player: PlayerState,
  { floorWeapons: { pickup } }: GameContent,
): number {
  const distance = distanceBetween(player.position, position);
  const reaches =
    landed && distance < pickup.distance && Math.abs(player.height - height) < pickup.height;
  return reaches ? distance : Infinity;
}

function pickerOf(
  weapon: FloorWeaponState,
  { players }: SimulationState,
  content: GameContent,
): PlayerState | null {
  let picker: PlayerState | null = null;
  let nearest = Infinity;
  for (const player of standing(players)) {
    const distance = reachTo(weapon, player, content);
    if (player.weapons[weapon.chassis] || distance >= nearest) continue;
    picker = player;
    nearest = distance;
  }
  return picker;
}
