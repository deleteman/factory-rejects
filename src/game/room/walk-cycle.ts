import type { DrawPosition } from '../loop/simulation-runner';
import type { AnimationStep } from '../sprites/sprite-library';

const TICKS_PER_IDLE_FRAME = 10;
/** En el aire se queda en un cuadro con las piernas abiertas. */
const AIR_POSE: AnimationStep = { animation: 'correr', step: 2 };

/** Las piernas avanzan con la distancia: si va más lento, también da pasos más lentos. */
export class WalkCycle {
  readonly #pixelsPerFrame: number;
  #distance = 0;
  #last: { x: number; y: number } | undefined;

  constructor(pixelsPerFrame: number) {
    this.#pixelsPerFrame = pixelsPerFrame;
  }

  pose(
    { x, y, moving }: DrawPosition,
    { tick, inTheAir }: { tick: number; inTheAir: boolean },
  ): AnimationStep {
    const last = this.#last ?? { x, y };
    this.#distance += Math.hypot(x - last.x, y - last.y);
    this.#last = { x, y };
    if (inTheAir) return AIR_POSE;
    if (moving) {
      return { animation: 'correr', step: Math.floor(this.#distance / this.#pixelsPerFrame) };
    }
    return { animation: 'quieto', step: Math.floor(tick / TICKS_PER_IDLE_FRAME) };
  }
}
