import type { Rect } from '../../collision/collision';
import type { GameContent, PuddleContent } from '../../content/schemas';
import { clamp, type Vector } from '../../math/vector';
import type { PuddleState, SimulationState } from '../simulation-state';

export function puddleContentOf(
  { kind }: Pick<PuddleState, 'kind'>,
  { puddles }: Pick<GameContent, 'puddles'>,
): PuddleContent {
  const content = puddles.kinds[kind];
  if (!content) throw new Error(`No existe el charco ${kind}`);
  return content;
}

/** Si ese punto está adentro del óvalo. */
function covers({ position, size }: PuddleState, { x, y }: Vector, content: GameContent): boolean {
  const { width, height } = content.puddles.sizes[size];
  const across = (x - position.x) / (width / 2);
  const down = (y - position.y) / (height / 2);
  return across * across + down * down < 1;
}

export function reachesArea(puddle: PuddleState, area: Rect, content: GameContent): boolean {
  const { x, y } = puddle.position;
  const nearest = {
    x: clamp(x, area.x, area.x + area.width),
    y: clamp(y, area.y, area.y + area.height),
  };
  return covers(puddle, nearest, content);
}

interface Feet {
  position: Vector;
  height: number;
}

/** Los que pisa: cuentan los pies. El que salta pasa por encima. */
export function puddlesUnder(
  { puddles }: SimulationState,
  { position, height }: Feet,
  content: GameContent,
): PuddleState[] {
  return puddles.active.filter(
    (puddle) => puddle.height === height && covers(puddle, position, content),
  );
}

/** Qué parte de su velocidad le queda. Dos encimados no frenan más que uno. */
export function speedLeft(state: SimulationState, feet: Feet, content: GameContent): number {
  const slows = puddlesUnder(state, feet, content).map(
    (puddle) => puddleContentOf(puddle, content).slow ?? 0,
  );
  return 1 - Math.max(0, ...slows);
}
