import type { DeviceReading } from './device-reading';
import { readStick } from './stick';

// Los números del orden estándar de los navegadores.
const JUMP_BUTTON = 0;
const REPLACE_BUTTON = 2;
const SWAP_BUTTON = 5;
const THROW_BUTTON = 6;
const SHOOT_BUTTON = 7;
/** View en Xbox, Select en otros. */
const LEAVE_BUTTON = 8;
/** Apretar el stick derecho. */
const MARK_BUTTON = 11;

function isPressed({ buttons }: Gamepad, button: number): boolean {
  return buttons[button]?.pressed ?? false;
}

/** Los mandos. Recuerda qué botones venían apretados, para los que actúan una sola vez. */
export class Gamepads {
  /** Los que cada mando tenía apretados en la lectura anterior. */
  #held = new Map<number, ReadonlySet<number>>();

  /** Convierte lo que da `navigator.getGamepads()`, que deja lugares vacíos en la lista. */
  read(gamepads: readonly (Gamepad | null)[]): DeviceReading[] {
    const readings: DeviceReading[] = [];
    const held = new Map<number, ReadonlySet<number>>();
    for (const gamepad of gamepads) {
      // Sin el orden estándar, un gatillo en reposo puede parecer un stick a fondo.
      if (!gamepad?.connected || gamepad.mapping !== 'standard') continue;
      const [leftX = 0, leftY = 0, rightX = 0, rightY = 0] = gamepad.axes;
      const before = this.#held.get(gamepad.index);
      const tapped = (button: number) => isPressed(gamepad, button) && !before?.has(button);
      held.set(
        gamepad.index,
        new Set(gamepad.buttons.flatMap(({ pressed }, button) => (pressed ? [button] : []))),
      );
      readings.push({
        device: `gamepad-${gamepad.index}`,
        pressed: gamepad.buttons.some((button) => button.pressed),
        jump: isPressed(gamepad, JUMP_BUTTON),
        shoot: isPressed(gamepad, SHOOT_BUTTON),
        swap: tapped(SWAP_BUTTON) ? 'next' : null,
        throw: tapped(THROW_BUTTON),
        replace: tapped(REPLACE_BUTTON),
        mark: tapped(MARK_BUTTON),
        leave: isPressed(gamepad, LEAVE_BUTTON),
        move: readStick(leftX, leftY),
        aim: readStick(rightX, rightY),
      });
    }
    this.#held = held;
    return readings;
  }
}
