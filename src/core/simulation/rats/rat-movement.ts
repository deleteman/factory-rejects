import { resolvePosition } from '../../collision/collision';
import { roomObstacles, supportHeight, touchesStep } from '../../collision/room-solids';
import type { GameContent, RatContent } from '../../content/schemas';
import { vectorLength, type Vector } from '../../math/vector';
import { canWalkTo, CELL, ChaseField, distanceBetween } from '../../navigation/chase-field';
import { secondsToTicks, TICKS_PER_SECOND } from '../../simulation-constants';
import { advanceFlight } from '../flight';
import { standing } from '../health';
import { advancePush } from '../push';
import type { PlayerState, RatState, SimulationState } from '../simulation-state';

// Con el tirón entero, las del montón temblarían.
const SEPARATION = 0.8;

/** Cuánto se mete en el cuerpo del que alcanzó. */
const OVERLAP = 4;

/** Todas las Rats persiguen, suben, caen y se hacen lugar. */
export function advanceRats(state: SimulationState, content: GameContent): void {
  const { alive } = state.rats;
  if (alive.length === 0) return;
  const { rat: ratContent } = content.enemies;
  const players = standing(state.players);
  // Sin nadie en pie se quedan donde están.
  const field = players.length > 0 ? chaseField(players, content) : null;
  for (const rat of alive) {
    const { step, left } = advancePush(rat.push);
    rat.push = left;
    if (step.x !== 0 || step.y !== 0) {
      const target = { x: rat.position.x + step.x, y: rat.position.y + step.y };
      moveTo(rat, target, { room: content.room, radius: ratContent.bodyRadius });
    } else if (field) chase(rat, field, { players, content });
    advanceMotion(rat, content);
  }
  separate(alive, content.room, ratContent);
}

function chaseField(players: readonly PlayerState[], { room, enemies }: GameContent): ChaseField {
  const { bodyRadius: radius, hop, runSpeed } = enemies.rat;
  const goals = players.map(({ position, height }) => ({
    position,
    // En el aire, lo que tiene debajo: al que salta en el piso lo esperan abajo.
    level: supportHeight(room, position, { radius, height }),
  }));
  // Rodear algo conviene si lleva menos que el aviso.
  return new ChaseField(room, goals, { radius, climbCost: hop.warning * runSpeed });
}

function nearestPlayer(position: Vector, players: readonly PlayerState[]): Vector {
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
  rat: RatState,
  field: ChaseField,
  { room, enemies }: GameContent,
): { to: Vector; climb: boolean } | null {
  const walker = { ...rat, radius: enemies.rat.bodyRadius };
  const path = field.pathFrom(rat.position, rat.height);
  const goal = path.at(-1);
  if (goal && canWalkTo(room, walker, goal.position)) return { to: goal.position, climb: false };
  let target: Vector | null = null;
  for (const { position, level } of path) {
    if (canWalkTo(room, walker, position)) {
      target = position;
      continue;
    }
    const near = !target || distanceBetween(target, rat.position) < CELL;
    if (near && level > rat.height) return { to: position, climb: true };
    target ??= position;
    break;
  }
  return target && { to: target, climb: false };
}

function chase(
  rat: RatState,
  field: ChaseField,
  { players, content }: { players: readonly PlayerState[]; content: GameContent },
): void {
  const { room, enemies } = content;
  const { runSpeed, bodyRadius: radius } = enemies.rat;
  const player = nearestPlayer(rat.position, players);
  const { to, climb } = waypoint(rat, field, content) ?? { to: player, climb: false };
  const way = { x: to.x - rat.position.x, y: to.y - rat.position.y };
  const distance = vectorLength(way);
  if (distance === 0) return;
  rat.facing = { x: way.x / distance, y: way.y / distance };
  if (rat.motion.type === 'warning') return;
  // Ya lo alcanzó: encimarse más lo taparía.
  const reach = radius + content.players.bodyRadius - OVERLAP;
  const gap = distanceBetween(rat.position, player) - reach;
  const step = Math.min(runSpeed / TICKS_PER_SECOND, Math.max(0, gap));
  const target = {
    x: rat.position.x + rat.facing.x * step,
    y: rat.position.y + rat.facing.y * step,
  };
  if (climb && rat.motion.type === 'grounded') {
    if (touchesStep(room, target, { radius, height: rat.height })) {
      rat.motion = { type: 'warning', ticks: 0 };
      return;
    }
  }
  moveTo(rat, target, { room, radius });
}

function moveTo(
  rat: RatState,
  target: Vector,
  { room, radius }: { room: GameContent['room']; radius: number },
): void {
  rat.position = resolvePosition(rat.position, target, radius, roomObstacles(room, rat.height));
}

function advanceMotion(rat: RatState, { room, enemies }: GameContent): void {
  const { bodyRadius: radius, hop } = enemies.rat;
  const { height } = rat;
  const support = supportHeight(room, rat.position, { radius, height });
  if (rat.motion.type === 'grounded' || rat.motion.type === 'warning') {
    if (support < height) rat.motion = { type: 'falling', ticks: 0, from: height };
    else if (rat.motion.type === 'warning') {
      rat.motion.ticks++;
      const ready = rat.motion.ticks > secondsToTicks(hop.warning);
      if (ready) rat.motion = { type: 'airborne', ticks: 0, from: height };
      return;
    } else return;
  }
  const flight = advanceFlight(rat.motion, hop, { height, support });
  rat.height = flight.height;
  if (flight.landed) rat.motion = { type: 'grounded' };
}

/** Las que se enciman se empujan. Una arriba de una caja no molesta a las de abajo. */
function separate(rats: readonly RatState[], room: GameContent['room'], rat: RatContent): void {
  const { bodyRadius: radius, body } = rat;
  for (const [index, first] of rats.entries()) {
    for (const second of rats.slice(index + 1)) {
      if (Math.abs(first.height - second.height) >= body.height / 2) continue;
      const distance = distanceBetween(first.position, second.position);
      if (distance >= 2 * radius) continue;
      const push = ((2 * radius - distance) / 2) * SEPARATION;
      const away =
        distance > 0
          ? {
              x: (second.position.x - first.position.x) / distance,
              y: (second.position.y - first.position.y) / distance,
            }
          : { x: 1, y: 0 };
      for (const { rat: pushed, side } of [
        { rat: first, side: -push },
        { rat: second, side: push },
      ]) {
        const { x, y } = pushed.position;
        moveTo(pushed, { x: x + away.x * side, y: y + away.y * side }, { room, radius });
      }
    }
  }
}
