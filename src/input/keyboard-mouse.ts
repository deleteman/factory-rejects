import { limitLength, type Vector } from '../core/math/vector';
import type { DeviceReading } from './device-reading';

// Por lugar físico y no por letra: en un teclado francés, WASD sigue estando en el mismo sitio.
const SHOOT_BUTTON = 0;
const JUMP_KEY = 'Space';
const MOVE_KEYS = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD' } as const;

function isBrowserKey(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.altKey || event.metaKey || /^F\d+$/.test(event.code);
}

/** Teclado y mouse. Hay que llamar a `dispose` al cerrar la escena. */
export class KeyboardMouse {
  readonly #canvas: HTMLCanvasElement;
  readonly #listeners = new AbortController();
  readonly #held = new Set<string>();
  // Queda anotado hasta la próxima lectura: un toque rápido puede empezar y terminar entre dos pasos.
  #pressed = false;
  #jumped = false;
  #shot = false;
  #shooting = false;
  #mouse: Vector | undefined;

  constructor(page: Window, canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    const { signal } = this.#listeners;
    page.addEventListener(
      'keydown',
      (event) => {
        this.#onKeyDown(event);
      },
      { signal },
    );
    page.addEventListener('keyup', (event) => this.#held.delete(event.code), { signal });
    page.addEventListener(
      'blur',
      () => {
        this.#held.clear();
        this.#shooting = false;
      },
      { signal },
    );
    page.addEventListener(
      'mousemove',
      ({ clientX, clientY }) => (this.#mouse = { x: clientX, y: clientY }),
      { signal },
    );
    canvas.addEventListener(
      'mousedown',
      ({ button }) => {
        this.#pressed = true;
        if (button === SHOOT_BUTTON) this.#shot = this.#shooting = true;
      },
      { signal },
    );
    // En toda la página: el botón se puede soltar afuera del juego.
    page.addEventListener(
      'mouseup',
      ({ button }) => {
        if (button === SHOOT_BUTTON) this.#shooting = false;
      },
      { signal },
    );
    canvas.addEventListener(
      'contextmenu',
      (event) => {
        event.preventDefault();
      },
      { signal },
    );
  }

  read(): DeviceReading {
    const pressed = this.#pressed;
    const jump = this.#jumped || this.#held.has(JUMP_KEY);
    this.#pressed = false;
    this.#jumped = false;
    const shoot = this.#shot || this.#shooting;
    this.#shot = false;
    return {
      device: 'keyboard',
      pressed,
      jump,
      shoot,
      move: this.#move(),
      aim: { x: 0, y: 0 },
      pointer: this.#pointer(),
    };
  }

  dispose(): void {
    this.#listeners.abort();
  }

  #onKeyDown(event: KeyboardEvent): void {
    if (isBrowserKey(event)) return;
    this.#held.add(event.code);
    this.#pressed = true;
    if (event.code === JUMP_KEY) this.#jumped = true;
  }

  #move(): Vector {
    const axis = (negative: string, positive: string) =>
      Number(this.#held.has(positive)) - Number(this.#held.has(negative));
    const { up, left, down, right } = MOVE_KEYS;
    return limitLength({ x: axis(left, right), y: axis(up, down) }, 1);
  }

  /** Se calcula al leer, porque el juego cambia de lugar y de tamaño con la ventana. */
  #pointer(): Vector | undefined {
    if (!this.#mouse) return undefined;
    const { left, top, width, height } = this.#canvas.getBoundingClientRect();
    return {
      x: ((this.#mouse.x - left) * this.#canvas.width) / width,
      y: ((this.#mouse.y - top) * this.#canvas.height) / height,
    };
  }
}
