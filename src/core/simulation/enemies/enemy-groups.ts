import { resolvePosition } from '../../collision/collision';
import { roomObstacles } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom } from '../../random/random';
import { secondsToTicks } from '../../simulation-constants';
import { contentOf } from './enemy-kind';
import { standing } from '../health';
import type { SimulationState } from '../simulation-state';

/** Cuando no queda ningún enemigo, espera un momento y trae otro grupo. */
export function advanceGroups(state: SimulationState, content: GameContent): void {
  const { enemies } = state;
  const players = standing(state.players);
  const { size, delay } = content.enemies.groups;
  if (enemies.alive.length > 0 || players.length === 0 || size === 0) {
    enemies.emptyTicks = 0;
    return;
  }
  enemies.emptyTicks++;
  if (enemies.emptyTicks < secondsToTicks(delay)) return;
  enemies.emptyTicks = 0;
  const spawn = farthestSpawn(state, content.room.enemySpawns);
  for (let count = 0; count < size; count++) addEnemy(state, spawn, content);
}

/** El que está más lejos de todos: así nadie los ve salir encima. */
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

function addEnemy({ enemies, random }: SimulationState, spawn: Vector, content: GameContent): void {
  const { groups } = content.enemies;
  const { kind } = groups;
  const { bodyRadius, health } = contentOf({ kind }, content);
  const offset = () => (nextRandom(random) * 2 - 1) * groups.spread;
  const wanted = { x: spawn.x + offset(), y: spawn.y + offset() };
  enemies.alive.push({
    id: enemies.nextId++,
    kind,
    position: resolvePosition(spawn, wanted, bodyRadius, roomObstacles(content.room, 0)),
    height: 0,
    motion: { type: 'grounded' },
    facing: { x: 0, y: 1 },
    health,
    push: { x: 0, y: 0 },
    corrosion: null,
  });
}
