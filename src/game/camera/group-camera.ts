import { frameGroup, keepInRoom, type CameraView } from '../../core/framing/frame-group';
import type { Vector } from '../../core/math/vector';

// Cuánto tarda en recorrer dos tercios del camino cuando el centro del grupo cambia de golpe.
const SLIDE_MS = 150;

/** Sigue al grupo sin retraso, y se desliza cuando cambia cuántos son. */
export class GroupCamera {
  #scroll: Vector | undefined;
  #count = 0;
  /** Lo que falta para llegar al encuadre. */
  #behind: Vector = { x: 0, y: 0 };

  /** `positions` tiene que tener al menos una. Devuelve píxeles enteros, para que nada tiemble. */
  update(positions: readonly Vector[], view: CameraView, elapsedMs: number): Vector {
    const target = frameGroup(positions, view);
    if (this.#scroll && positions.length !== this.#count) {
      this.#behind = { x: this.#scroll.x - target.x, y: this.#scroll.y - target.y };
    }
    this.#count = positions.length;
    const remaining = Math.exp(-elapsedMs / SLIDE_MS);
    this.#behind = { x: this.#behind.x * remaining, y: this.#behind.y * remaining };
    const x = target.x + this.#behind.x;
    const y = target.y + this.#behind.y;
    this.#scroll = keepInRoom({ x, y }, view);
    return { x: Math.round(this.#scroll.x), y: Math.round(this.#scroll.y) };
  }
}
