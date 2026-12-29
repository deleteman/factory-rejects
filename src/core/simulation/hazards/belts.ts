import { resolvePosition, type Rect } from '../../collision/collision';
import { roomObstacles } from '../../collision/room-solids';
import type { Room } from '../../content/room-schema';
import type { GameContent } from '../../content/schemas';
import type { Vector } from '../../math/vector';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import { contentByEnemy, contentOf } from '../enemies/enemy-kind';
import type { DroppedState, EnemyState, PlayerState, SimulationState } from '../simulation-state';

type Carried = PlayerState | EnemyState | DroppedState;

/** Lo que cae o salta no toca la cinta. */
function restsOnFloor(body: Carried): boolean {
  if (body.height !== 0) return false;
  if ('rise' in body) return body.landed && body.rise === 0;
  return body.motion.type !== 'airborne' && body.motion.type !== 'falling';
}

/** El borde izquierdo cuenta: el que queda justo en la unión de dos pedazos sigue con el segundo. */
function isOver({ x, y }: Vector, area: Rect): boolean {
  return x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height;
}

/** Cuánto lo corre en este paso la cinta que pisa. Cuenta el centro del cuerpo. */
export function carriedBy(
  body: Carried,
  { room, hazards }: Pick<GameContent, 'room' | 'hazards'>,
): number {
  const carries =
    restsOnFloor(body) &&
    room.hazards.some(({ type, area }) => type === 'belt' && isOver(body.position, area));
  return carries ? hazards.belt.speed / TICKS_PER_SECOND : 0;
}

function carry(
  body: Carried,
  { room, radius }: { room: Room; radius: number },
  content: GameContent,
): void {
  const step = carriedBy(body, content);
  if (step === 0) return;
  const target: Vector = { x: body.position.x + step, y: body.position.y };
  body.position = resolvePosition(body.position, target, radius, roomObstacles(room, 0));
}

/** Las cintas se llevan a todos hacia la derecha, también a los caídos y a lo que hay para agarrar. */
export function advanceBelts(state: SimulationState, content: GameContent): void {
  const { room, players, floorWeapons, healthDrops } = content;
  if (!room.hazards.some(({ type }) => type === 'belt')) return;
  const contentFor = contentByEnemy(content);
  for (const player of state.players) carry(player, { room, radius: players.bodyRadius }, content);
  for (const enemy of state.enemies.alive) {
    const { bodyRadius: radius } = contentOf(enemy, content);
    carry(enemy, { room: contentFor(enemy).room, radius }, content);
  }
  for (const weapon of state.floorWeapons.lying) {
    carry(weapon, { room, radius: floorWeapons.bodyRadius }, content);
  }
  for (const drop of state.healthDrops.lying) {
    carry(drop, { room, radius: healthDrops.bodyRadius }, content);
  }
}
