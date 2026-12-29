import { entryInto } from '../../collision/collision';
import { supportHeight } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import { clamp, dot, vectorLength, type Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import { firstHit, targetsNow } from '../bullet-targets';
import { damageCover } from '../covers';
import type { SimulationEvent } from '../events';
import { hurt, standing } from '../health';
import type { EnemyBulletState, PlayerState, SimulationState } from '../simulation-state';

/** Mueve las balas enemigas un paso, y saca las que pegaron. A los otros enemigos los atraviesan. */
export function advanceEnemyBullets(
  state: SimulationState,
  content: GameContent,
): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  state.enemyBullets = state.enemyBullets.filter((bullet) => {
    const hit = moveBullet(state, bullet, content);
    if (hit) events.push(...hit);
    return !hit;
  });
  return events;
}

/** Devuelve lo que pasó si pegó contra algo, y `null` si sigue volando. */
function moveBullet(
  state: SimulationState,
  bullet: EnemyBulletState,
  content: GameContent,
): SimulationEvent[] | null {
  const { position: from, velocity } = bullet;
  const speed = vectorLength(velocity);
  // El primer paso la lleva hasta la punta del arma, y le pega a lo que haya en el medio.
  const length = bullet.flown === 0 ? bullet.muzzleDistance : speed / TICKS_PER_SECOND;
  const wanted = {
    x: from.x + (velocity.x / speed) * length,
    y: from.y + (velocity.y / speed) * length,
  };
  const wall = firstHit(targetsNow(state, content, bullet), (area) =>
    entryInto(from, wanted, area),
  );
  const part = wall?.at ?? 1;
  const to = { x: from.x + (wanted.x - from.x) * part, y: from.y + (wanted.y - from.y) * part };
  bullet.position = to;
  bullet.flown += length * part;
  bullet.height = heightOf(bullet, content);
  const player = firstTouched(state, bullet, { from, to }, content);
  if (player) return [hurt(state, { player, from, damage: bullet.damage }, content)];
  if (!wall) return null;
  const { cover } = wall.target;
  return cover === undefined
    ? []
    : [damageCover(state, { cover, damage: bullet.damage, by: null }, content)];
}

/** Sube o baja hasta la altura de su blanco, sin meterse en lo que tiene debajo. */
function heightOf(bullet: EnemyBulletState, { room }: GameContent): number {
  const { from, to, reach, flown, position, radius } = bullet;
  const progress = reach > 0 ? Math.min(1, flown / reach) : 1;
  const line = from + (to - from) * progress;
  return Math.max(line, supportHeight(room, position, { radius, height: Math.max(from, to) }));
}

/** Los que saltan por encima, o están en otro nivel, se salvan. Y los recién golpeados también. */
function firstTouched(
  { players }: SimulationState,
  { height, radius, clearance }: EnemyBulletState,
  { from, to }: { from: Vector; to: Vector },
  content: GameContent,
): PlayerState | null {
  let first: PlayerState | null = null;
  let nearest = Infinity;
  for (const player of standing(players)) {
    if (player.safeTicks > 0 || Math.abs(player.height - height) >= clearance) continue;
    const closest = closestPoint(player.position, from, to);
    if (distanceBetween(closest, player.position) >= radius + content.players.bodyRadius) continue;
    const at = distanceBetween(from, closest);
    if (at >= nearest) continue;
    first = player;
    nearest = at;
  }
  return first;
}

/** El punto de ese camino que pasa más cerca. */
function closestPoint(point: Vector, from: Vector, to: Vector): Vector {
  const way = { x: to.x - from.x, y: to.y - from.y };
  const length = dot(way, way);
  if (length === 0) return from;
  const at = clamp(dot({ x: point.x - from.x, y: point.y - from.y }, way) / length, 0, 1);
  return { x: from.x + way.x * at, y: from.y + way.y * at };
}
