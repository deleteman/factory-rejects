import { resolvePosition } from '../collision/collision';
import { roomObstacles } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import { GROUP_SPAN } from '../framing/frame-group';
import { clamp, type Vector } from '../math/vector';
import { secondsToTicks, TICKS_PER_SECOND } from '../simulation-constants';
import type { PlayerId } from './commands';
import { arrive } from './comeback';
import type { SimulationEvent } from './events';
import { standing } from './health';
import type { PlayerState, SimulationState } from './simulation-state';

type Axis = 'x' | 'y';
type Positions = ReadonlyMap<PlayerId, Vector>;
interface Range {
  from: number;
  to: number;
}

/** Dónde está cada uno, para saber después cuánto se movió. */
export function positionsOf(players: readonly PlayerState[]): Positions {
  return new Map(players.map(({ id, position }) => [id, { ...position }]));
}

/**
 * Entre dónde y dónde tiene que quedar el grupo para que la pantalla muestre a todos. Lo que uno
 * avanza hacia afuera arrastra en la misma medida al del otro extremo: al quieto se lo lleva, y si
 * tiran para lados opuestos se frenan los dos.
 */
function rangeOf(
  axis: Axis,
  group: readonly PlayerState[],
  { before, content }: { before: Positions; content: GameContent },
): Range {
  const at = (player: PlayerState) => player.position[axis];
  const first = group.reduce((one, other) => (at(other) < at(one) ? other : one));
  const last = group.reduce((one, other) => (at(other) > at(one) ? other : one));
  const excess = at(last) - at(first) - GROUP_SPAN[axis];
  if (excess <= 0) return { from: at(first), to: at(last) };
  const moved = (player: PlayerState) => at(player) - (before.get(player.id)?.[axis] ?? at(player));
  const outward = { first: Math.max(0, -moved(first)), last: Math.max(0, moved(last)) };
  const total = outward.first + outward.last;
  // Si ya venían más separados, se juntan de a poco y no de un salto.
  const pull = Math.min(excess, total + content.players.runSpeed / TICKS_PER_SECOND);
  const extra = Math.max(0, pull - total);
  const share = total > 0 ? Math.min(pull, total) / total : 0;
  return {
    from: at(first) + outward.last * share + extra / 2,
    to: at(last) - outward.first * share - extra / 2,
  };
}

/** Lo lleva adentro de esos límites, sin atravesar nada. Devuelve si llegó. */
function bringInside(
  player: PlayerState,
  { x, y }: Record<Axis, Range>,
  { players, room }: GameContent,
): boolean {
  const { position, height } = player;
  const target = { x: clamp(position.x, x.from, x.to), y: clamp(position.y, y.from, y.to) };
  if (target.x === position.x && target.y === position.y) return true;
  const obstacles = roomObstacles(room, height);
  player.position = resolvePosition(position, target, players.bodyRadius, obstacles);
  return !isOutside(player.position, { x, y });
}

// Lo que puede dejar el redondeo.
const TOUCHING = 1e-6;

function isOutside(position: Vector, range: Record<Axis, Range>): boolean {
  return (['x', 'y'] as const).some(
    (axis) =>
      position[axis] < range[axis].from - TOUCHING || position[axis] > range[axis].to + TOUCHING,
  );
}

/** Los demás no se alejan del que quedó trabado: si no, saldría de la pantalla. */
function waitFor(
  stuck: readonly PlayerState[],
  others: readonly PlayerState[],
  { ranges, content }: { ranges: Record<Axis, Range>; content: GameContent },
): void {
  const around = (axis: Axis): Range => {
    // Al ir juntándose de a poco, por un momento están más separados que el límite.
    const span = Math.max(GROUP_SPAN[axis], ranges[axis].to - ranges[axis].from);
    const places = stuck.map(({ position }) => position[axis]);
    return { from: Math.max(...places) - span, to: Math.min(...places) + span };
  };
  const reach = { x: around('x'), y: around('y') };
  for (const player of others) bringInside(player, reach, content);
}

/**
 * Nadie en pie sale de la pantalla: quien avanza arrastra al que se queda. El que pasa un rato
 * trabado contra algo mientras tiran de él cae del cielo junto al grupo, con la vida que tenía.
 */
export function holdGroup(
  state: SimulationState,
  before: Positions,
  content: GameContent,
): SimulationEvent[] {
  const group = standing(state.players);
  const stuck: PlayerState[] = [];
  if (group.length > 1) {
    const ranges = {
      x: rangeOf('x', group, { before, content }),
      y: rangeOf('y', group, { before, content }),
    };
    stuck.push(...group.filter((player) => !bringInside(player, ranges, content)));
    const others = group.filter((player) => !stuck.includes(player));
    if (stuck.length > 0) waitFor(stuck, others, { ranges, content });
  }
  for (const player of state.players) {
    player.stuckTicks = stuck.includes(player) ? player.stuckTicks + 1 : 0;
  }
  const tired = stuck.filter(
    ({ stuckTicks }) => stuckTicks >= secondsToTicks(content.players.stuckDelay),
  );
  const rest = group.filter((player) => !tired.includes(player));
  // Si se trabaron todos, no hay junto a quién caer.
  if (rest.length === 0) return [];
  return tired.map((player) => {
    const { id: playerId, position, height } = player;
    const event = { type: 'playerRescued', playerId, position: { ...position }, height } as const;
    player.stuckTicks = 0;
    arrive(player, rest, { state, content });
    return event;
  });
}
