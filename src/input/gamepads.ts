import type { DeviceReading } from './device-reading';
import { readStick } from './stick';

// Los números del orden estándar de los navegadores.
const JUMP_BUTTON = 0;
const SHOOT_BUTTON = 7;

function isPressed({ buttons }: Gamepad, button: number): boolean {
  return buttons[button]?.pressed ?? false;
}

/** Convierte lo que da `navigator.getGamepads()`, que deja lugares vacíos en la lista. */
export function readGamepads(gamepads: readonly (Gamepad | null)[]): DeviceReading[] {
  const readings: DeviceReading[] = [];
  for (const gamepad of gamepads) {
    // Sin el orden estándar, un gatillo en reposo puede parecer un stick a fondo.
    if (!gamepad?.connected || gamepad.mapping !== 'standard') continue;
    const [leftX = 0, leftY = 0, rightX = 0, rightY = 0] = gamepad.axes;
    readings.push({
      device: `gamepad-${gamepad.index}`,
      pressed: gamepad.buttons.some((button) => button.pressed),
      jump: isPressed(gamepad, JUMP_BUTTON),
      shoot: isPressed(gamepad, SHOOT_BUTTON),
      move: readStick(leftX, leftY),
      aim: readStick(rightX, rightY),
    });
  }
  return readings;
}
