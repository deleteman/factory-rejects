import { entryInto, type Rect } from '../collision/collision';
import { bulletTargets, type BulletReach } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import type { Vector } from '../math/vector';
import { isBroken } from './covers';
import { enemyTarget } from './enemies/enemy-damage';
import type { BulletState, EnemiesState, EnemyState, SimulationState } from './simulation-state';

/** Lo que un tiro puede chocar en este momento, según desde dónde se hizo. */
export function targetsNow(state: SimulationState, content: GameContent, reach: BulletReach) {
  const { handHeight } = content.players;
  return bulletTargets(content.room, { ...reach, handHeight }).filter(
    ({ cover }) => cover === undefined || !isBroken(state, cover),
  );
}

interface Path {
  from: Vector;
  to: Vector;
}

interface Hit<Target> {
  target: Target;
  /** Cuál de sus rectángulos chocó. */
  area: Rect;
  /** En qué parte del camino, de 0 a 1. */
  at: number;
}

/** Lo primero que choca en el camino. */
export function firstHit<Target extends { areas: readonly Rect[] }>(
  targets: readonly Target[],
  entry: (area: Rect) => number | null,
): Hit<Target> | null {
  let first: Hit<Target> | null = null;
  for (const target of targets) {
    for (const area of target.areas) {
      const at = entry(area);
      if (at !== null && (!first || at < first.at)) first = { target, area, at };
    }
  }
  return first;
}

export function isInside({ x, y }: Vector, area: Rect): boolean {
  return x > area.x && x < area.x + area.width && y > area.y && y < area.y + area.height;
}

export function grow({ x, y, width, height }: Rect, by: number): Rect {
  return { x: x - by, y: y - by, width: width + 2 * by, height: height + 2 * by };
}

/**
 * A diferencia de una caja, a un enemigo que ya está encima del arma también le pega. Pero al que
 * solo roza por su tamaño, y queda atrás, no.
 */
function entryIntoBody({ from, to }: Path, body: Rect, radius: number): number | null {
  const area = grow(body, radius);
  if (!isInside(from, area)) return entryInto(from, to, area);
  const middle = { x: body.x + body.width / 2, y: body.y + body.height / 2 };
  const ahead = (to.x - from.x) * (middle.x - from.x) + (to.y - from.y) * (middle.y - from.y) > 0;
  return ahead || isInside(from, body) ? 0 : null;
}

/** A los que todavía les puede pegar ese tiro. */
export function enemiesFor({ alive }: EnemiesState, { leaving, hits }: BulletState): EnemyState[] {
  return alive.filter(({ id }) => id !== leaving && !hits.includes(id));
}

export function firstEnemy(
  { enemies }: SimulationState,
  bullet: BulletState,
  to: Vector,
  content: GameContent,
) {
  const path = { from: bullet.position, to };
  const targets = enemiesFor(enemies, bullet).map((enemy) => ({
    enemy,
    areas: [enemyTarget(enemy, bullet, content)],
  }));
  return firstHit(targets, (area) => entryIntoBody(path, area, bullet.radius));
}
