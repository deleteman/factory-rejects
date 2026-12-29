import type { AnimationStep } from '../sprites/sprite-library';

/** En qué cuadros de la carrera apoya el pie: el `at` de cada tanda de `every`. */
export interface Stride {
  every: number;
  at: number;
}

interface Feet {
  pose: AnimationStep;
  inTheAir: boolean;
  isDown: boolean;
}

/** Cuándo suenan los pies de un jugador. Sale de lo que se ve: el núcleo no sabe de pasos. */
export class Footfalls {
  readonly #stride: Stride;
  #wasInTheAir = false;
  /** Cuántos apoyos llevaba. Vacío si no venía corriendo. */
  #footfalls: number | null = null;

  constructor(stride: Stride) {
    this.#stride = stride;
  }

  /** Una vez por cuadro. */
  update({ pose, inTheAir, isDown }: Feet): 'paso' | 'caida' | null {
    const landed = this.#wasInTheAir && !inTheAir;
    this.#wasInTheAir = inTheAir;
    const before = this.#footfalls;
    const running = pose.animation === 'correr' && !inTheAir && !isDown;
    const { every, at } = this.#stride;
    this.#footfalls = running ? Math.floor((pose.step - at) / every) : null;
    if (isDown) return null;
    if (landed) return 'caida';
    return before !== null && this.#footfalls !== null && this.#footfalls > before ? 'paso' : null;
  }
}
