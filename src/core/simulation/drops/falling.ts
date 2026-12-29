import { resolvePosition } from '../../collision/collision';
import { roomObstacles, supportHeight } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom, type RandomState } from '../../random/random';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { DroppedState, PlayerState } from '../simulation-state';

/** Un rebote más lento que esto, en píxeles por segundo, no se nota: se queda quieto. */
const RESTING_SPEED = 30;

/** Sale saltando de donde murió el enemigo, hacia un lado cualquiera. */
export function tossFrom(
  random: RandomState,
  { position, height }: { position: Vector; height: number },
  { floorWeapons: { fall } }: Pick<GameContent, 'floorWeapons'>,
): DroppedState {
  const sideways = () => (nextRandom(random) * 2 - 1) * fall.spread;
  return {
    position: { ...position },
    height,
    velocity: { x: sideways(), y: sideways() },
    rise: fall.launch,
    landed: false,
  };
}

/** Cae rebotando. Uno quieto vuelve a caer si se rompe la caja que lo sostenía. */
export function advanceFall(drop: DroppedState, radius: number, content: GameContent): void {
  const { gravity, bounciness } = content.floorWeapons.fall;
  const { position, velocity, height } = drop;
  if (drop.rise === 0 && supportHeight(content.room, position, { radius, height }) === height) {
    return;
  }
  const wanted = {
    x: position.x + velocity.x / TICKS_PER_SECOND,
    y: position.y + velocity.y / TICKS_PER_SECOND,
  };
  drop.position = resolvePosition(position, wanted, radius, roomObstacles(content.room, height));
  const support = supportHeight(content.room, drop.position, { radius, height });
  drop.rise -= gravity / TICKS_PER_SECOND;
  drop.height += drop.rise / TICKS_PER_SECOND;
  if (drop.rise > 0 || drop.height > support) return;
  drop.height = support;
  drop.landed = true;
  const rebound = -drop.rise * bounciness;
  const rests = rebound < RESTING_SPEED;
  drop.rise = rests ? 0 : rebound;
  drop.velocity = rests
    ? { x: 0, y: 0 }
    : { x: velocity.x * bounciness, y: velocity.y * bounciness };
}

/** A cuánto le queda a ese jugador, o `Infinity` si no lo alcanza. */
export function reachTo(
  { position, height, landed }: DroppedState,
  player: PlayerState,
  pickup: { distance: number; height: number },
): number {
  const distance = distanceBetween(player.position, position);
  const reaches =
    landed && distance < pickup.distance && Math.abs(player.height - height) < pickup.height;
  return reaches ? distance : Infinity;
}

/** Entre varios, se lo lleva el más cercano. */
export function nearestTo(
  drop: DroppedState,
  players: readonly PlayerState[],
  pickup: { distance: number; height: number },
): PlayerState | null {
  let picker: PlayerState | null = null;
  let nearest = Infinity;
  for (const player of players) {
    const distance = reachTo(drop, player, pickup);
    if (distance >= nearest) continue;
    picker = player;
    nearest = distance;
  }
  return picker;
}
