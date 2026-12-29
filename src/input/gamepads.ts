import type { DeviceReading } from './device-reading';
import { readStick } from './stick';

// Los números del orden estándar de los navegadores.
const JUMP_BUTTON = 0;
const SWAP_BUTTON = 5;
const SHOOT_BUTTON = 7;

function isPressed({ buttons }: Gamepad, button: number): boolean {
  return buttons[button]?.pressed ?? false;
}

/** Los mandos. Recuerda qué botones venían apretados, para los que actúan una sola vez. */
export class Gamepads {
  /** Los mandos que en la lectura anterior tenían apretado el de cambiar de arma. */
  #swapping = new Set<number>();

  /** Convierte lo que da `navigator.getGamepads()`, que deja lugares vacíos en la lista. */
  read(gamepads: readonly (Gamepad | null)[]): DeviceReading[] {
    const readings: DeviceReading[] = [];
    const swapping = new Set<number>();
    for (const gamepad of gamepads) {
      // Sin el orden estándar, un gatillo en reposo puede parecer un stick a fondo.
      if (!gamepad?.connected || gamepad.mapping !== 'standard') continue;
      const [leftX = 0, leftY = 0, rightX = 0, rightY = 0] = gamepad.axes;
      if (isPressed(gamepad, SWAP_BUTTON)) swapping.add(gamepad.index);
      const swaps = swapping.has(gamepad.index) && !this.#swapping.has(gamepad.index);
      readings.push({
        device: `gamepad-${gamepad.index}`,
        pressed: gamepad.buttons.some((button) => button.pressed),
        jump: isPressed(gamepad, JUMP_BUTTON),
        shoot: isPressed(gamepad, SHOOT_BUTTON),
        swap: swaps ? 'next' : null,
        move: readStick(leftX, leftY),
        aim: readStick(rightX, rightY),
      });
    }
    this.#swapping = swapping;
    return readings;
  }
}
