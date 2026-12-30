import { beforeEach, describe, expect, it } from 'vitest';
import { vectorLength } from '../core/math/vector';
import { KeyboardMouse } from './keyboard-mouse';

// El juego mide 640×360 y se ve al doble, corrido 100 px a la derecha.
class FakeCanvas extends EventTarget {
  width = 640;
  height = 360;
  getBoundingClientRect() {
    return { left: 100, top: 0, width: 1280, height: 720 };
  }
}

let page: EventTarget;
let canvas: FakeCanvas;
let keyboard: KeyboardMouse;

function send(target: EventTarget, type: string, data: object = {}): Event {
  const event = Object.assign(new Event(type, { cancelable: true }), data);
  target.dispatchEvent(event);
  return event;
}
const press = (...codes: string[]) => {
  for (const code of codes) send(page, 'keydown', { code });
};

beforeEach(() => {
  page = new EventTarget();
  canvas = new FakeCanvas();
  keyboard = new KeyboardMouse(page as Window, canvas as unknown as HTMLCanvasElement);
});

describe('teclado', () => {
  it('mueve con WASD', () => {
    press('KeyW');
    expect(keyboard.read().move).toEqual({ x: 0, y: -1 });
    send(page, 'keyup', { code: 'KeyW' });
    press('KeyD');
    expect(keyboard.read().move).toEqual({ x: 1, y: 0 });
  });

  it('en diagonal no pasa del máximo', () => {
    press('KeyS', 'KeyD');
    const { move } = keyboard.read();
    expect(vectorLength(move)).toBeCloseTo(1);
    expect(move.x).toBeCloseTo(move.y);
  });

  it('dos teclas opuestas se anulan', () => {
    press('KeyA', 'KeyD');
    expect(keyboard.read().move).toEqual({ x: 0, y: 0 });
  });

  it('suelta todo cuando la ventana pierde el foco: nadie avisa que la tecla subió', () => {
    press('KeyD');
    send(page, 'blur');
    expect(keyboard.read().move).toEqual({ x: 0, y: 0 });
  });

  it('una tecla apretada y soltada entre dos pasos igual cuenta, una sola vez', () => {
    press('Enter');
    send(page, 'keyup', { code: 'Enter' });
    expect(keyboard.read().pressed).toBe(true);
    expect(keyboard.read().pressed).toBe(false);
  });

  it('salta con el espacio mientras está apretado, y un toque entre dos pasos también cuenta', () => {
    press('Space');
    expect(keyboard.read().jump).toBe(true);
    expect(keyboard.read().jump).toBe(true);
    send(page, 'keyup', { code: 'Space' });
    expect(keyboard.read().jump).toBe(false);
    press('Space');
    send(page, 'keyup', { code: 'Space' });
    expect(keyboard.read().jump).toBe(true);
    expect(keyboard.read().jump).toBe(false);
  });

  it('Retroceso sirve para irse mientras está apretado, y repetido no cuenta como otro toque', () => {
    press('Backspace');
    expect(keyboard.read()).toMatchObject({ pressed: true, leave: true });
    send(page, 'keydown', { code: 'Backspace', repeat: true });
    expect(keyboard.read()).toMatchObject({ pressed: false, leave: true });
    send(page, 'keyup', { code: 'Backspace' });
    expect(keyboard.read().leave).toBe(false);
  });

  it('los atajos y las teclas de función son del navegador, no del juego', () => {
    press('F12');
    send(page, 'keydown', { code: 'KeyD', ctrlKey: true });
    expect(keyboard.read()).toMatchObject({ pressed: false, move: { x: 0, y: 0 } });
  });
});

describe('cambiar de arma', () => {
  // La hora de un evento es de solo lectura: hay que ponérsela aparte.
  const wheel = (deltaY: number, timeStamp: number, data: object = {}) => {
    const event = Object.assign(new Event('wheel'), { deltaY, ...data });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    canvas.dispatchEvent(event);
  };

  it('1, 2 y 3 eligen cada una la suya, una sola vez aunque quede apretada', () => {
    const chosen = ['Digit1', 'Digit2', 'Digit3'].map((code) => {
      press(code);
      return keyboard.read().swap;
    });
    expect(chosen).toEqual(['pistol', 'smg', 'cannon']);
    send(page, 'keydown', { code: 'Digit3', repeat: true });
    expect(keyboard.read().swap).toBeNull();
  });

  it('E reemplaza el arma, una sola vez aunque quede apretada', () => {
    press('KeyE');
    expect(keyboard.read().replace).toBe(true);
    send(page, 'keydown', { code: 'KeyE', repeat: true });
    expect(keyboard.read().replace).toBe(false);
  });

  it('Q marca una pieza, una sola vez aunque quede apretada', () => {
    press('KeyQ');
    expect(keyboard.read().mark).toBe(true);
    send(page, 'keydown', { code: 'KeyQ', repeat: true });
    expect(keyboard.read().mark).toBe(false);
  });

  it('la rueda va a la siguiente o a la anterior', () => {
    wheel(100, 1000);
    expect(keyboard.read().swap).toBe('next');
    expect(keyboard.read().swap).toBeNull();
    wheel(-100, 2000);
    expect(keyboard.read().swap).toBe('previous');
  });

  it('muchos avisos seguidos cuentan como uno, y con Ctrl es el zoom del navegador', () => {
    wheel(5, 1000);
    keyboard.read();
    wheel(5, 1016);
    expect(keyboard.read().swap).toBeNull();
    wheel(100, 2000, { ctrlKey: true });
    expect(keyboard.read().swap).toBeNull();
  });
});

describe('mouse', () => {
  it('no apunta hasta que se mueve', () => {
    expect(keyboard.read().pointer).toBeUndefined();
  });

  it('da la posición en píxeles del juego, no de la ventana', () => {
    send(page, 'mousemove', { clientX: 740, clientY: 360 });
    expect(keyboard.read().pointer).toEqual({ x: 320, y: 180 });
  });

  it('dispara con el clic izquierdo mientras está apretado, aunque se suelte afuera del juego', () => {
    send(canvas, 'mousedown', { button: 0 });
    expect(keyboard.read().shoot).toBe(true);
    expect(keyboard.read().shoot).toBe(true);
    send(page, 'mouseup', { button: 0 });
    expect(keyboard.read().shoot).toBe(false);
  });

  it('un clic entre dos pasos también dispara, una sola vez', () => {
    send(canvas, 'mousedown', { button: 0 });
    send(page, 'mouseup', { button: 0 });
    expect(keyboard.read().shoot).toBe(true);
    expect(keyboard.read().shoot).toBe(false);
  });

  it('el clic derecho no dispara, y perder el foco suelta el gatillo', () => {
    send(canvas, 'mousedown', { button: 2 });
    expect(keyboard.read().shoot).toBe(false);
    send(canvas, 'mousedown', { button: 0 });
    keyboard.read();
    send(page, 'blur');
    expect(keyboard.read().shoot).toBe(false);
  });

  it('el clic derecho tira el arma, una sola vez aunque quede apretado', () => {
    send(canvas, 'mousedown', { button: 2 });
    expect(keyboard.read()).toMatchObject({ throw: true, shoot: false });
    expect(keyboard.read().throw).toBe(false);
  });

  it('un clic en el juego cuenta como botón, y el derecho no abre el menú', () => {
    send(canvas, 'mousedown');
    expect(keyboard.read().pressed).toBe(true);
    expect(send(canvas, 'contextmenu').defaultPrevented).toBe(true);
  });
});

it('deja de escuchar al cerrar la escena', () => {
  keyboard.dispose();
  press('KeyD');
  send(canvas, 'mousedown');
  expect(keyboard.read()).toMatchObject({ pressed: false, move: { x: 0, y: 0 } });
});
