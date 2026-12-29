import { resolvePosition } from '../../collision/collision';
import { roomObstacles } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { distanceBetween } from '../../navigation/chase-field';
import { nextRandom } from '../../random/random';
import { secondsToTicks } from '../../simulation-constants';
import { contentOf } from './enemy-kind';
import { loadGun } from './enemy-gun';
import type { SimulationEvent } from '../events';
import { standing } from '../health';
import type { SimulationState } from '../simulation-state';

/** Una cantidad pensada para un jugador, con los que se sumaron. */
function forPlayers(count: number, players: number, { waves }: Pick<GameContent, 'waves'>): number {
  return Math.round(count * (1 + waves.perPlayer * (players - 1)));
}

/** Cuántos de cada tipo trae esa oleada. */
export function enemiesIn(
  wave: number,
  players: number,
  content: Pick<GameContent, 'waves'>,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(content.waves.kinds).map(([kind, { from, count, growth, most }]) => {
      const alone = wave < from ? 0 : Math.min(most, Math.floor(count + growth * (wave - from)));
      return [kind, forPlayers(alone, players, content)];
    }),
  );
}

/** Cuando quedan pocos enemigos, espera un momento y trae la próxima oleada. */
export function advanceWaves(state: SimulationState, content: GameContent): SimulationEvent[] {
  const { enemies, players } = state;
  const { enterWith, delay, points, kinds } = content.waves;
  const someoneComes = Object.values(kinds).some(({ most }) => most > 0);
  const few = enemies.alive.length <= forPlayers(enterWith, players.length, content);
  if (!someoneComes || standing(players).length === 0 || !few) {
    enemies.waitedTicks = 0;
    return [];
  }
  enemies.waitedTicks++;
  if (enemies.waitedTicks < secondsToTicks(delay)) return [];
  enemies.waitedTicks = 0;
  enemies.wave++;
  const spawns = farthestSpawns(state, content.room.enemySpawns).slice(0, points);
  const coming = Object.entries(enemiesIn(enemies.wave, players.length, content)).flatMap(
    ([kind, count]) => Array.from({ length: count }, () => kind),
  );
  for (const [index, kind] of coming.entries()) {
    const spawn = spawns[index % spawns.length];
    if (spawn) addEnemy(state, { kind, spawn }, content);
  }
  return [{ type: 'waveEntered', wave: enemies.wave }];
}

/** Primero los que están más lejos de todos: así nadie los ve salir encima. */
function farthestSpawns({ players }: SimulationState, spawns: readonly Vector[]): Vector[] {
  const distanceTo = (spawn: Vector) =>
    Math.min(...players.map(({ position }) => distanceBetween(position, spawn)));
  return spawns.toSorted((a, b) => distanceTo(b) - distanceTo(a));
}

function addEnemy(
  { enemies, random }: SimulationState,
  { kind, spawn }: { kind: string; spawn: Vector },
  content: GameContent,
): void {
  const { spread } = content.waves;
  const { bodyRadius, health, gun } = contentOf({ kind }, content);
  const offset = () => (nextRandom(random) * 2 - 1) * spread;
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
    gun: gun ? loadGun(random, gun) : null,
    hitBy: [],
  });
}
