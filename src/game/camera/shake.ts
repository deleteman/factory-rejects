import type { Vector } from '../../core/math/vector';
import type { CameraView } from '../../core/framing/frame-group';

const REACH = 9;
const FADE_MS = 420;
// Dos ritmos que no coinciden, para que no parezca un vaivén.
const RHYTHM = { x: 0.071, y: 0.093 };

/** La sacudida de la pantalla. Los golpes no se suman: manda el más fuerte, así nunca se descontrola. */
export class Shake {
  /** De 0 a 1. */
  #force = 0;
  #time = 0;

  hit(force: number): void {
    this.#force = Math.max(this.#force, Math.min(1, force));
  }

  /** Cuánto se corre la pantalla en este cuadro, en píxeles enteros. `strength` la regula, de 0 a 1. */
  update(elapsedMs: number, strength: number): Vector {
    this.#time += elapsedMs;
    // Al cuadrado: los golpes chicos casi no se notan, y los grandes sí.
    const reach = REACH * this.#force ** 2 * strength;
    this.#force = Math.max(0, this.#force - elapsedMs / FADE_MS);
    if (reach === 0) return { x: 0, y: 0 };
    return {
      x: Math.round(reach * Math.sin(this.#time * RHYTHM.x)),
      y: Math.round(reach * Math.cos(this.#time * RHYTHM.y)),
    };
  }
}

/** Si ese punto de la sala se ve, con la pantalla puesta ahí. */
export function isInView(point: Vector, scroll: Vector, screen: CameraView['screen']): boolean {
  const { x, y } = { x: point.x - scroll.x, y: point.y - scroll.y };
  return x >= 0 && y >= 0 && x <= screen.width && y <= screen.height;
}

/** Contra un borde se sacude para el otro lado: así no muestra afuera de la sala, y se nota igual. */
export function shakeWithin(scroll: Vector, offset: Vector, { screen, room }: CameraView): Vector {
  const move = (from: number, by: number, last: number) => {
    const fits = last < 0 || (from + by >= 0 && from + by <= last);
    return from + (fits ? by : -by);
  };
  return {
    x: move(scroll.x, offset.x, room.width - screen.width),
    y: move(scroll.y, offset.y, room.height - screen.height),
  };
}
