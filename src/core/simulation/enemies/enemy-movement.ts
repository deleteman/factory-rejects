import { overlaps, resolvePosition } from '../../collision/collision';
import { roomObstacles, supportHeight, touchesStep } from '../../collision/room-solids';
import type { GameContent } from '../../content/schemas';
import { vectorLength, type Vector } from '../../math/vector';
import {
  canWalkTo,
  CELL,
  ChaseField,
  distanceBetween,
  type PathPoint,
} from '../../navigation/chase-field';
import { secondsToTicks, TICKS_PER_SECOND } from '../../simulation-constants';
import { advanceFlight } from '../flight';
import { standing } from '../health';
import type { SimulationEvent } from '../events';
import { planShot } from './enemy-gun';
import { contentByEnemy, contentOf, type ContentFor } from './enemy-kind';
import { faceTowards } from './shield';
import { speedLeft } from '../puddles/under-feet';
import { advancePush } from '../push';
import type { PlayerState, EnemyState, SimulationState } from '../simulation-state';

// Con el tirón entero, las del montón temblarían.
const SEPARATION = 0.8;

/** Cuánto se mete en el cuerpo del que alcanzó. */
const OVERLAP = 4;

/** Todos los enemigos persiguen o disparan, suben, caen y se hacen lugar. */
export function advanceEnemies(state: SimulationState, content: GameContent): SimulationEvent[] {
  const events: SimulationEvent[] = [];
  const { alive } = state.enemies;
  const contentFor = contentByEnemy(content);
  if (alive.length === 0) return events;
  const players = standing(state.players);
  const avoids = avoidingPresses(content);
  const walled = withPressesAsWalls(content);
  // Uno por tipo, y según si rodea las prensas: cada cuerpo pasa por lugares distintos.
  const fields = new Map<string, ChaseField>();
  const fieldFor = ({ kind }: EnemyState, own: GameContent): ChaseField => {
    const key = `${kind} ${own === walled}`;
    const field = fields.get(key) ?? chaseField(players, { kind }, own);
    fields.set(key, field);
    return field;
  };
  for (const enemy of alive) {
    const own = contentFor(enemy);
    const { step, left } = advancePush(enemy.push);
    enemy.push = left;
    if (step.x !== 0 || step.y !== 0) {
      const target = { x: enemy.position.x + step.x, y: enemy.position.y + step.y };
      moveTo(enemy, target, { room: own.room, radius: contentOf(enemy, content).bodyRadius });
      // Sin nadie en pie se quedan donde están.
    } else if (players.length > 0) {
      const speed = speedLeft(state, enemy, content);
      const walking = avoids(enemy) ? walled : own;
      const plan = planShot(state, { enemy, players }, content);
      if (plan.type === 'fire')
        events.push({ type: 'enemyFired', enemy: enemy.id, kind: enemy.kind });
      if (plan.type === 'chase') {
        chase(enemy, () => fieldFor(enemy, walking), { players, content: walking, speed });
      }
      if (plan.type === 'walk') relocate(enemy, plan.way, { content: walking, speed });
    }
    advanceMotion(enemy, own);
  }
  separate(alive, contentFor);
  return events;
}

/** Quien rodea las prensas camina como si fueran paredes. Si quedó abajo de una, sale como cualquiera. */
function avoidingPresses(content: GameContent): (enemy: EnemyState) => boolean {
  const presses = content.room.hazards.filter(({ type }) => type === 'press');
  return (enemy) => {
    const { avoidsPresses, bodyRadius } = contentOf(enemy, content);
    if (!avoidsPresses || presses.length === 0) return false;
    return !presses.some(({ area }) => overlaps(enemy.position, bodyRadius, area));
  };
}

function withPressesAsWalls(content: GameContent): GameContent {
  const { room } = content;
  const presses = room.hazards.flatMap(({ type, area }) =>
    type === 'press' ? [{ sprite: '', x: area.x, y: area.y, footprint: area }] : [],
  );
  return { ...content, room: { ...room, walls: [...room.walls, ...presses] } };
}

/** Camina hacia ese lado sin dejar de mirar al jugador. Si algo lo frena, prueba para el otro. */
function relocate(
  enemy: EnemyState,
  way: Vector,
  { content, speed }: { content: GameContent; speed: number },
): void {
  const { runSpeed, bodyRadius: radius } = contentOf(enemy, content);
  const step = (runSpeed * speed) / TICKS_PER_SECOND;
  const { x, y } = enemy.position;
  moveTo(enemy, { x: x + way.x * step, y: y + way.y * step }, { room: content.room, radius });
  const blocked = distanceBetween(enemy.position, { x, y }) < step / 2;
  if (blocked && enemy.gun) enemy.gun.side = enemy.gun.side === 1 ? -1 : 1;
}

function chaseField(
  players: readonly PlayerState[],
  enemy: Pick<EnemyState, 'kind'>,
  content: GameContent,
): ChaseField {
  const { room } = content;
  const { bodyRadius: radius, hop, runSpeed } = contentOf(enemy, content);
  const goals = players.map(({ position, height }) => ({
    position,
    // En el aire, lo que tiene debajo: al que salta en el piso lo esperan abajo.
    level: supportHeight(room, position, { radius, height }),
  }));
  // Rodear algo conviene si lleva menos que el aviso.
  return new ChaseField(room, goals, { radius, climbCost: hop.warning * runSpeed });
}

function nearestPosition(position: Vector, players: readonly PlayerState[]): Vector {
  let nearest = position;
  let distance = Infinity;
  for (const player of players) {
    const candidate = distanceBetween(player.position, position);
    if (candidate >= distance) continue;
    nearest = player.position;
    distance = candidate;
  }
  return nearest;
}

/** El punto más lejano del camino al que se llega derecho, o el escalón que hay que subir. */
function waypoint(
  enemy: EnemyState,
  { players, field }: { players: readonly PlayerState[]; field: () => ChaseField },
  content: GameContent,
): { to: Vector; climb: boolean } | null {
  const { room } = content;
  const walker = { ...enemy, radius: contentOf(enemy, content).bodyRadius };
  // Con un solo jugador, el camino termina en él: si llega derecho, no hace falta armar el mapa.
  const only = players.length === 1 ? players[0] : undefined;
  if (only && canWalkTo(room, walker, only.position)) return { to: only.position, climb: false };
  const path = field().pathFrom(enemy.position, enemy.height);
  const goal = path.at(-1);
  if (goal && canWalkTo(room, walker, goal.position)) return { to: goal.position, climb: false };
  return nextStop(enemy, path, (position) => canWalkTo(room, walker, position));
}

/** Hasta dónde llega derecho por ese camino, o el escalón con el que se topa. */
function nextStop(
  enemy: EnemyState,
  path: readonly PathPoint[],
  canReach: (position: Vector) => boolean,
): { to: Vector; climb: boolean } | null {
  let target: Vector | null = null;
  for (const { position, level } of path) {
    if (canReach(position)) {
      target = position;
      continue;
    }
    const near = !target || distanceBetween(target, enemy.position) < CELL;
    if (near && level > enemy.height) return { to: position, climb: true };
    target ??= position;
    break;
  }
  return target && { to: target, climb: false };
}

function chase(
  enemy: EnemyState,
  field: () => ChaseField,
  {
    players,
    content,
    speed,
  }: { players: readonly PlayerState[]; content: GameContent; speed: number },
): void {
  const { room } = content;
  const enemyContent = contentOf(enemy, content);
  const { runSpeed, bodyRadius: radius } = enemyContent;
  const player = nearestPosition(enemy.position, players);
  const { to, climb } = waypoint(enemy, { players, field }, content) ?? {
    to: player,
    climb: false,
  };
  const way = { x: to.x - enemy.position.x, y: to.y - enemy.position.y };
  const distance = vectorLength(way);
  if (distance === 0) return;
  const direction = { x: way.x / distance, y: way.y / distance };
  faceTowards(enemy, direction, enemyContent);
  if (enemy.motion.type === 'warning') return;
  // Ya lo alcanzó: encimarse más lo taparía.
  const reach = radius + content.players.bodyRadius - OVERLAP;
  const gap = distanceBetween(enemy.position, player) - reach;
  const step = Math.min((runSpeed * speed) / TICKS_PER_SECOND, Math.max(0, gap));
  const target = {
    x: enemy.position.x + direction.x * step,
    y: enemy.position.y + direction.y * step,
  };
  if (climb && enemy.motion.type === 'grounded') {
    if (touchesStep(room, target, { radius, height: enemy.height })) {
      enemy.motion = { type: 'warning', ticks: 0 };
      return;
    }
  }
  moveTo(enemy, target, { room, radius });
}

function moveTo(
  enemy: EnemyState,
  target: Vector,
  { room, radius }: { room: GameContent['room']; radius: number },
): void {
  enemy.position = resolvePosition(
    enemy.position,
    target,
    radius,
    roomObstacles(room, enemy.height),
  );
}

function advanceMotion(enemy: EnemyState, content: GameContent): void {
  const { room } = content;
  const { bodyRadius: radius, hop } = contentOf(enemy, content);
  const { height } = enemy;
  const support = supportHeight(room, enemy.position, { radius, height });
  if (enemy.motion.type === 'grounded' || enemy.motion.type === 'warning') {
    if (support < height) enemy.motion = { type: 'falling', ticks: 0, from: height };
    else if (enemy.motion.type === 'warning') {
      enemy.motion.ticks++;
      const ready = enemy.motion.ticks > secondsToTicks(hop.warning);
      if (ready) enemy.motion = { type: 'airborne', ticks: 0, from: height };
      return;
    } else return;
  }
  const flight = advanceFlight(enemy.motion, hop, { height, support });
  enemy.height = flight.height;
  if (flight.landed) enemy.motion = { type: 'grounded' };
}

/** Los que se enciman se empujan. Uno arriba de una caja no molesta a los de abajo. */
function separate(enemies: readonly EnemyState[], contentFor: ContentFor): void {
  for (const [index, first] of enemies.entries()) {
    const own = contentOf(first, contentFor(first));
    for (const second of enemies.slice(index + 1)) {
      const other = contentOf(second, contentFor(second));
      // El más bajo de los dos es el que puede quedar entero debajo del otro.
      const shortest = Math.min(own.body.height, other.body.height);
      if (Math.abs(first.height - second.height) >= shortest / 2) continue;
      const distance = distanceBetween(first.position, second.position);
      const gap = own.bodyRadius + other.bodyRadius;
      if (distance >= gap) continue;
      const push = ((gap - distance) / 2) * SEPARATION;
      const away =
        distance > 0
          ? {
              x: (second.position.x - first.position.x) / distance,
              y: (second.position.y - first.position.y) / distance,
            }
          : { x: 1, y: 0 };
      for (const { pushed, radius, side } of [
        { pushed: first, radius: own.bodyRadius, side: -push },
        { pushed: second, radius: other.bodyRadius, side: push },
      ]) {
        const { x, y } = pushed.position;
        moveTo(
          pushed,
          { x: x + away.x * side, y: y + away.y * side },
          { room: contentFor(pushed).room, radius },
        );
      }
    }
  }
}
