import { resolvePosition } from '../../collision/collision';
import { roomObstacles } from '../../collision/room-solids';
import { CHASSIS_NAMES, type GameContent } from '../../content/schemas';
import { secondsToTicks, TICKS_PER_SECOND } from '../../simulation-constants';
import { advanceFall, nearestTo, reachTo } from '../drops/falling';
import type { SimulationEvent } from '../events';
import { standing } from '../health';
import type { FloorWeaponState, PlayerState, SimulationState } from '../simulation-state';
import { throwWeapon } from './throw';
import { activeWeapon, readyWeapon } from './weapons';

/** Si no entra, se va la más vieja. */
export function addFloorWeapon(
  { floorWeapons }: SimulationState,
  weapon: Omit<FloorWeaponState, 'id'>,
  content: GameContent,
): void {
  const { lying, nextId } = floorWeapons;
  floorWeapons.nextId++;
  floorWeapons.lying = [...lying, { id: nextId, ...weapon }].slice(-content.floorWeapons.limit);
}

export function advanceFloorWeapons({ floorWeapons }: SimulationState, content: GameContent): void {
  for (const weapon of floorWeapons.lying) {
    advanceFall(weapon, content.floorWeapons.bodyRadius, content);
  }
}

/** Con pasar por encima alcanza, si no tiene ese chasis. Entre varios, se la lleva el más cercano. */
export function pickUpWeapons(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  for (const weapon of [...state.floorWeapons.lying]) {
    // Se mira de nuevo con cada una: la anterior pudo llenarle ese lugar.
    const without = standing(state.players).filter(({ weapons }) => !weapons[weapon.chassis]);
    const player = nearestTo(weapon, without, content.floorWeapons.pickup);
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
    const distance = reachTo(weapon, player, content.floorWeapons.pickup);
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
