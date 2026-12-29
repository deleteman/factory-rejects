import { overlaps, type Rect } from '../../collision/collision';
import { roomSolids, supportHeight } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import { clamp, type Vector } from '../../math/vector';
import type { PlayerId } from '../commands';
import { contentOf } from '../enemies/enemy-kind';
import type { SimulationEvent } from '../events';
import type { EnemyState, ShotState, SimulationState } from '../simulation-state';

/** El charco que deja un golpe si mata. */
export interface PuddleSource {
  kind: string;
  /** De quién es. `null` si no es de nadie. */
  by: PlayerId | null;
}

/** El que deja ese paso de su cadena, si es de los que dejan. */
export function puddleFrom({ plan, playerId }: ShotState, step: number): PuddleSource | null {
  const planned = plan[step];
  if (planned?.type !== 'projectile' || planned.puddle === undefined) return null;
  return { kind: planned.puddle, by: playerId };
}

/** El que deja por estar corroído, lo mate lo que lo mate. */
function fromCorrosion({ shots }: SimulationState, { corrosion }: EnemyState): PuddleSource | null {
  const shot = shots.active.find(({ id }) => id === corrosion?.source.shot);
  return shot && corrosion ? puddleFrom(shot, corrosion.source.step) : null;
}

/** Lo corre para que entre en eso. Si es más chico que el charco, lo centra. */
function fitInside({ x, y }: Vector, size: { width: number; height: number }, area: Rect): Vector {
  const fit = (value: number, start: number, length: number, half: number) =>
    length < 2 * half ? start + length / 2 : clamp(value, start + half, start + length - half);
  return {
    x: fit(x, area.x, area.width, size.width / 2),
    y: fit(y, area.y, area.height, size.height / 2),
  };
}

/** Un enemigo que muere por ácido o por lava deja un charco donde estaba. */
export function leavePuddle(
  state: SimulationState,
  enemy: EnemyState,
  { source, content }: { source: PuddleSource | null; content: GameContent },
): SimulationEvent[] {
  const { puddles } = state;
  const { kind, by } = source ?? fromCorrosion(state, enemy) ?? {};
  if (kind === undefined || by === undefined) return [];
  const { room } = content;
  const { puddle: size, bodyRadius: radius } = contentOf(enemy, content);
  const height = supportHeight(room, enemy.position, { radius, height: enemy.height });
  const below = roomSolids(room).find(
    (solid) => height > 0 && solid.top === height && overlaps(enemy.position, radius, solid),
  );
  const position = below
    ? fitInside(enemy.position, content.puddles.sizes[size], below)
    : { ...enemy.position };
  puddles.active.push({ id: puddles.nextId, kind, size, position, height, ticks: 0, by });
  puddles.nextId++;
  puddles.active = puddles.active.slice(-content.puddles.limit);
  return [{ type: 'puddleLeft', kind, position: { ...position }, height }];
}
