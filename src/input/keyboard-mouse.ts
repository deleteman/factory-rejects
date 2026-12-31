import { limitLength, type Vector } from '../core/math/vector';
import type { WeaponSwap } from '../core/simulation/commands';
import type { DeviceReading } from './device-reading';

// Por lugar físico y no por letra: en un teclado francés, WASD sigue estando en el mismo sitio.
const SHOOT_BUTTON = 0;
const THROW_BUTTON = 2;
const JUMP_KEY = 'Space';
const REPLACE_KEY = 'KeyE';
const MARK_KEY = 'KeyQ';
const LEAVE_KEY = 'Backspace';
const SWAP_KEYS: Partial<Record<string, WeaponSwap>> = {
  Digit1: 'pistol',
  Digit2: 'smg',
  Digit3: 'cannon',
};
// Un panel táctil manda decenas de avisos por gesto: sin esta espera, el arma daría vueltas sola.
const WHEEL_WAIT_MS = 80;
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
  #swap: WeaponSwap | null = null;
  #throw = false;
  #replace = false;
  #mark = false;
  #wheelAt = -Infinity;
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
        if (button === THROW_BUTTON) this.#throw = true;
      },
      { signal },
    );
    canvas.addEventListener(
      'wheel',
      (event) => {
        this.#onWheel(event);
      },
      { signal, passive: true },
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
    const swap = this.#swap;
    this.#swap = null;
    const once = { throw: this.#throw, replace: this.#replace, mark: this.#mark };
    this.#throw = false;
    this.#replace = false;
    this.#mark = false;
    return {
      device: 'keyboard',
      pressed,
      jump,
      shoot,
      swap,
      ...once,
      leave: this.#held.has(LEAVE_KEY),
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
    if (!event.repeat) this.#pressed = true;
    if (event.code === JUMP_KEY) this.#jumped = true;
    const swap = SWAP_KEYS[event.code];
    if (swap && !event.repeat) this.#swap = swap;
    if (event.code === REPLACE_KEY && !event.repeat) this.#replace = true;
    if (event.code === MARK_KEY && !event.repeat) this.#mark = true;
  }

  #onWheel({ deltaY, ctrlKey, timeStamp }: WheelEvent): void {
    // Con Ctrl, la rueda es el zoom del navegador.
    if (deltaY === 0 || ctrlKey || timeStamp - this.#wheelAt < WHEEL_WAIT_MS) return;
    this.#wheelAt = timeStamp;
    this.#swap = deltaY > 0 ? 'next' : 'previous';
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
