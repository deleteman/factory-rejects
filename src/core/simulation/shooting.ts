import { entersRect, type Rect } from '../collision/collision';
import { bulletSolids } from '../collision/room-solids';
import type { Room } from '../content/room-schema';
import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import type { PlayerState, SimulationState } from './simulation-state';

/** Un límite técnico, no de balance: cuatro jugadores con la Pistol no pasan de unos 25. */
export const MAX_BULLETS = 256;

/** Si está parado en algo más alto que el piso, o saltó desde ahí. */
function shootsFromAbove({ motion, height }: PlayerState): boolean {
  const inTheAir = motion.type === 'airborne' || motion.type === 'falling';
  return (inTheAir ? motion.from : height) > 0;
}

function isStopped(from: Vector, to: Vector, room: Room, solids: readonly Rect[]): boolean {
  const outside = to.x < 0 || to.y < 0 || to.x > room.width || to.y > room.height;
  return outside || solids.some((solid) => entersRect(from, to, solid));
}

/** Dispara hacia donde mira, si ya pasó el tiempo desde el tiro anterior. */
export function shoot(state: SimulationState, player: PlayerState, content: GameContent): void {
  if (player.shotCooldown > 0) return;
  const { shotsPerSecond, muzzleDistance } = content.chassis.pistol;
  const { speed } = content.pieces.nail;
  const { position, facing, height } = player;
  player.shotCooldown = Math.round(TICKS_PER_SECOND / shotsPerSecond);

  const muzzle = {
    x: position.x + facing.x * muzzleDistance,
    y: position.y + facing.y * muzzleDistance,
  };
  const overCovers = shootsFromAbove(player);
  // Pegado a una caja, la punta del arma queda del otro lado: el clavo se frena antes de salir.
  if (isStopped(position, muzzle, content.room, bulletSolids(content.room, overCovers))) return;
  if (state.bullets.length >= MAX_BULLETS) state.bullets.shift();
  const velocity = { x: facing.x * speed, y: facing.y * speed };
  state.bullets.push({ position: muzzle, height, velocity, overCovers });
}

/** Mueve los clavos un paso y saca los que chocaron o se fueron de la sala. */
export function advanceBullets(state: SimulationState, room: Room): void {
  if (state.bullets.length === 0) return;
  const fromFloor = bulletSolids(room, false);
  const fromAbove = bulletSolids(room, true);
  state.bullets = state.bullets.filter((bullet) => {
    const { position: from, velocity } = bullet;
    bullet.position = {
      x: from.x + velocity.x / TICKS_PER_SECOND,
      y: from.y + velocity.y / TICKS_PER_SECOND,
    };
    return !isStopped(from, bullet.position, room, bullet.overCovers ? fromAbove : fromFloor);
  });
}
