import { entryInto, overlaps } from '../../collision/collision';
import { bulletTargets, supportHeight, type BulletReach } from '../../collision/room-solids';
import type { GameContent, GunContent } from '../../content/schemas';
import { vectorLength, type Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom, type RandomState } from '../../random/random';
import { secondsToTicks } from '../../simulation-constants';
import { firstHit } from '../bullet-targets';
import type { EnemyGunState, EnemyState, PlayerState, SimulationState } from '../simulation-state';
import { contentOf } from './enemy-kind';

/** El primer tiro sale en cualquier momento: si no, un grupo dispararía todo junto. */
export function loadGun(random: RandomState, { interval }: GunContent): EnemyGunState {
  const cooldown = Math.floor(nextRandom(random) * secondsToTicks(interval));
  return { cooldown, aiming: null, side: anySide(random) };
}

function anySide(random: RandomState): -1 | 1 {
  return nextRandom(random) < 0.5 ? -1 : 1;
}

/** Lo que hace en este paso alguien que dispara. `chase` es perseguir, como los que no tienen arma. */
type ShotPlan =
  | { type: 'chase' }
  | { type: 'aim' }
  | { type: 'fire' }
  /** `way` es hacia dónde camina, con largo 1. */
  | { type: 'walk'; way: Vector };

/** Si lo ve, avisa, dispara y se reubica. Si no, lo busca. */
export function planShot(
  state: SimulationState,
  { enemy, players }: { enemy: EnemyState; players: readonly PlayerState[] },
  content: GameContent,
): ShotPlan {
  const { gun: numbers } = contentOf(enemy, content);
  const { gun } = enemy;
  if (!numbers || !gun) return { type: 'chase' };
  if (gun.cooldown > 0) gun.cooldown--;
  const target = nearestSeen(enemy, players, content);
  const distance = target ? faceTo(enemy, target.position) : 0;
  if (gun.aiming !== null) {
    if (--gun.aiming > 0) return { type: 'aim' };
    reload(gun, numbers, state.random);
    fire(state, { enemy, target, distance }, content);
    return { type: 'fire' };
  }
  // En medio de un brinco sigue el camino que traía.
  if (!target || enemy.motion.type !== 'grounded' || distance > numbers.range.max) {
    return { type: 'chase' };
  }
  if (gun.cooldown === 0) {
    gun.aiming = secondsToTicks(numbers.warning);
    return { type: 'aim' };
  }
  return { type: 'walk', way: aside(enemy.facing, gun.side, distance < numbers.range.min) };
}

/** Después de disparar elige para qué lado reubicarse. */
function reload(gun: EnemyGunState, { interval, warning }: GunContent, random: RandomState): void {
  gun.aiming = null;
  gun.cooldown = secondsToTicks(interval) - secondsToTicks(warning);
  gun.side = anySide(random);
}

/** Gira hacia ahí, y dice a cuánto está. Encima no hay hacia dónde girar: sigue como estaba. */
function faceTo(enemy: EnemyState, { x, y }: Vector): number {
  const { position } = enemy;
  const distance = distanceBetween(position, { x, y });
  if (distance > 0) {
    enemy.facing = { x: (x - position.x) / distance, y: (y - position.y) / distance };
  }
  return distance;
}

/** De costado, dando la vuelta. Si está muy cerca, también para atrás. */
function aside(facing: Vector, side: -1 | 1, back: boolean): Vector {
  const way = { x: -facing.y * side, y: facing.x * side };
  if (!back) return way;
  const away = { x: way.x - facing.x, y: way.y - facing.y };
  const length = vectorLength(away);
  return { x: away.x / length, y: away.y / length };
}

function nearestSeen(
  enemy: EnemyState,
  players: readonly PlayerState[],
  content: GameContent,
): PlayerState | null {
  let nearest: PlayerState | null = null;
  let distance = Infinity;
  for (const player of players) {
    const away = distanceBetween(player.position, enemy.position);
    if (away >= distance || !canHit(enemy, player, content)) continue;
    nearest = player;
    distance = away;
  }
  return nearest;
}

/** La altura en la que pisa. Al que salta le apunta abajo: por eso saltar esquiva. */
function levelOf({ position, height }: PlayerState, { room, players }: GameContent): number {
  return supportHeight(room, position, { radius: players.bodyRadius, height });
}

/** Desde arriba pasa por encima de las cajas, y hacia arriba, por encima del borde. */
function reachOf(enemy: EnemyState, level: number): BulletReach {
  const fromAbove = enemy.height > 0;
  return { overCovers: fromAbove, overPlatforms: fromAbove || level > 0 };
}

/** Si una bala le llega. A quien está parado en una caja le tira a la caja, que lo deja caer. */
function canHit(enemy: EnemyState, player: PlayerState, content: GameContent): boolean {
  const { room, players } = content;
  const reach = reachOf(enemy, levelOf(player, content));
  const targets = bulletTargets(room, { ...reach, handHeight: players.handHeight });
  const hit = firstHit(targets, (area) => entryInto(enemy.position, player.position, area));
  if (!hit) return true;
  return (
    hit.target.cover !== undefined &&
    player.height > 0 &&
    overlaps(player.position, players.bodyRadius, hit.area)
  );
}

/** Si dejó de verlo mientras avisaba, dispara igual hacia donde lo vio. */
function fire(
  { enemyBullets }: SimulationState,
  { enemy, target, distance }: { enemy: EnemyState; target: PlayerState | null; distance: number },
  content: GameContent,
): void {
  const { gun } = contentOf(enemy, content);
  if (!gun) return;
  const { position, height, facing } = enemy;
  const { speed, ...bullet } = gun.bullet;
  const to = target ? levelOf(target, content) : height;
  enemyBullets.push({
    position: { ...position },
    velocity: { x: facing.x * speed, y: facing.y * speed },
    ...{ height, from: height, to, reach: distance, flown: 0 },
    muzzleDistance: gun.muzzleDistance,
    ...reachOf(enemy, to),
    ...bullet,
  });
}
