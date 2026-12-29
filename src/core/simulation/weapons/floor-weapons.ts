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
import { activeWeapon, loadedWeapon } from './weapons';

type RatKilled = Extract<SimulationEvent, { type: 'ratKilled' }>;

/** Un rebote más lento que esto, en píxeles por segundo, no se nota: se queda quieta. */
const RESTING_SPEED = 30;

/**
 * Provisorio, hasta que la fase 4 traiga el director: pasada la espera, la próxima Rat que muere suelta
 * un arma. Cada jugador en pie hace correr la espera, así a cada uno le toca lo mismo.
 */
export function dropWeapons(
  state: SimulationState,
  events: readonly SimulationEvent[],
  content: GameContent,
): void {
  const { floorWeapons } = state;
  const { interval, limit } = content.floorWeapons;
  floorWeapons.waitedTicks += standing(state.players).length;
  if (floorWeapons.waitedTicks < secondsToTicks(interval)) return;
  const killed = events.find((event): event is RatKilled => event.type === 'ratKilled');
  if (!killed) return;
  floorWeapons.waitedTicks = 0;
  floorWeapons.lying.push(createFloorWeapon(state, killed, content));
  floorWeapons.lying = floorWeapons.lying.slice(-limit);
}

function createFloorWeapon(
  { floorWeapons, random }: SimulationState,
  { position, height }: RatKilled,
  content: GameContent,
): FloorWeaponState {
  const { launch, spread } = content.floorWeapons.fall;
  const sideways = () => (nextRandom(random) * 2 - 1) * spread;
  return {
    id: floorWeapons.nextId++,
    chassis: pickRandom(random, CHASSIS_NAMES),
    pieces: randomPieces(random, content),
    position: { ...position },
    height,
    velocity: { x: sideways(), y: sideways() },
    rise: launch,
    landed: false,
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
    if (!player) continue;
    const { id, chassis, pieces } = weapon;
    const emptyHanded = !activeWeapon(player);
    player.weapons[chassis] = loadedWeapon(pieces, chassis, content);
    if (emptyHanded) player.active = chassis;
    state.floorWeapons.lying = state.floorWeapons.lying.filter((other) => other !== weapon);
    events.push({ type: 'weaponPicked', playerId: player.id, weapon: id, chassis });
  }
  return events;
}

function pickerOf(
  { position, height, chassis, landed }: FloorWeaponState,
  { players }: SimulationState,
  { floorWeapons: { pickup } }: GameContent,
): PlayerState | null {
  if (!landed) return null;
  let picker: PlayerState | null = null;
  let nearest = pickup.distance;
  for (const player of standing(players)) {
    const distance = distanceBetween(player.position, position);
    const reaches = distance < nearest && Math.abs(player.height - height) < pickup.height;
    if (!reaches || player.weapons[chassis]) continue;
    picker = player;
    nearest = distance;
  }
  return picker;
}
