import { entryInto } from '../collision/collision';
import type { GameContent } from '../content/schemas';
import { dot, turnTowards, vectorLength, type Vector } from '../math/vector';
import { TICKS_PER_SECOND } from '../simulation-constants';
import { firstHit, ratsFor, targetsNow } from './bullet-targets';
import { middleOf } from './explosions';
import { ratTarget } from './rats/rat-damage';
import type { BulletState, SimulationState } from './simulation-state';

// Más por paso que un cuarto de vuelta sería darse vuelta, no doblar.
const MOST_PER_STEP = 90;

/** Dobla un poco un tiro con Magnet hacia la Rat más cercana que tenga adelante y a la vista. */
export function steer(state: SimulationState, bullet: BulletState, content: GameContent): void {
  if (bullet.homingRange === 0) return;
  const way = wayToNearest(state, bullet, content);
  if (!way) return;
  const degrees = Math.min(bullet.homingTurn / TICKS_PER_SECOND, MOST_PER_STEP);
  bullet.velocity = turnTowards(bullet.velocity, way, degrees);
}

function wayToNearest(
  state: SimulationState,
  bullet: BulletState,
  content: GameContent,
): Vector | null {
  const { position, velocity, homingRange } = bullet;
  const near = ratsFor(state.rats, bullet)
    .map((rat) => {
      const middle = middleOf(ratTarget(rat, bullet, content));
      const way = { x: middle.x - position.x, y: middle.y - position.y };
      return { middle, way, distance: vectorLength(way) };
    })
    // Solo las de adelante: a una muy cerca le daría vueltas sin alcanzarla nunca.
    .filter(({ way, distance }) => distance < homingRange && dot(velocity, way) > 0)
    .sort((one, other) => one.distance - other.distance);
  if (near.length === 0) return null;
  const inTheWay = targetsNow(state, content, bullet);
  const isClear = (to: Vector) =>
    firstHit(inTheWay, (area) => entryInto(position, to, area)) === null;
  return near.find(({ middle }) => isClear(middle))?.way ?? null;
}
