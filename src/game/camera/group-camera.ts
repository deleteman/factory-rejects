import { clamp, type Vector } from '../../core/math/vector';

interface Size {
  width: number;
  height: number;
}

export interface CameraView {
  screen: Size;
  room: Size;
}

// Cuánto tarda en recorrer dos tercios del camino cuando el centro del grupo cambia de golpe.
const SLIDE_MS = 150;

function scrollWithin(scroll: number, screen: number, room: number): number {
  return room < screen ? (room - screen) / 2 : clamp(scroll, 0, room - screen);
}

function keepInRoom({ x, y }: Vector, { screen, room }: CameraView): Vector {
  return {
    x: scrollWithin(x, screen.width, room.width),
    y: scrollWithin(y, screen.height, room.height),
  };
}

/**
 * La esquina de arriba a la izquierda de lo que se ve, para encuadrar al grupo sin salir de la sala.
 * El centro es el medio entre los más alejados, no el promedio: así entran todos los que se pueda.
 */
export function frameGroup(positions: readonly Vector[], view: CameraView): Vector {
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const x = middle(positions.map((position) => position.x)) - view.screen.width / 2;
  const y = middle(positions.map((position) => position.y)) - view.screen.height / 2;
  return keepInRoom({ x, y }, view);
}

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
