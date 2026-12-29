import { resolvePosition } from '../../collision/collision';
import { roomObstacles } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom } from '../../random/random';
import { secondsToTicks } from '../../simulation-constants';
import { standing } from '../health';
import type { SimulationState } from '../simulation-state';

/** Cuando no queda ninguna Rat, espera un momento y trae otro grupo. */
export function advanceGroups(state: SimulationState, content: GameContent): void {
  const { rats } = state;
  const players = standing(state.players);
  const { size, delay } = content.enemies.groups;
  if (rats.alive.length > 0 || players.length === 0 || size === 0) {
    rats.emptyTicks = 0;
    return;
  }
  rats.emptyTicks++;
  if (rats.emptyTicks < secondsToTicks(delay)) return;
  rats.emptyTicks = 0;
  const spawn = farthestSpawn(state, content.room.enemySpawns);
  for (let count = 0; count < size; count++) addRat(state, spawn, content);
}

/** El que está más lejos de todos: así nadie las ve salir encima. */
function farthestSpawn({ players }: SimulationState, spawns: readonly Vector[]): Vector {
  let farthest = { x: 0, y: 0 };
  let distance = -1;
  for (const spawn of spawns) {
    const nearest = Math.min(...players.map(({ position }) => distanceBetween(position, spawn)));
    if (nearest <= distance) continue;
    farthest = spawn;
    distance = nearest;
  }
  return farthest;
}

function addRat({ rats, random }: SimulationState, spawn: Vector, content: GameContent): void {
  const { rat, groups } = content.enemies;
  const offset = () => (nextRandom(random) * 2 - 1) * groups.spread;
  const wanted = { x: spawn.x + offset(), y: spawn.y + offset() };
  rats.alive.push({
    id: rats.nextId++,
    position: resolvePosition(spawn, wanted, rat.bodyRadius, roomObstacles(content.room, 0)),
    height: 0,
    motion: { type: 'grounded' },
    facing: { x: 0, y: 1 },
    health: rat.health,
    push: { x: 0, y: 0 },
    corrosion: null,
  });
}
