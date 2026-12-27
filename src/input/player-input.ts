import type { Vector } from '../core/math/vector';
import type { SimulationCommand } from '../core/simulation/commands';
import type { PlayerState } from '../core/simulation/simulation-state';
import { DeviceCommands } from './device-commands';
import { readGamepads } from './gamepads';
import { KeyboardMouse } from './keyboard-mouse';

/** Los controles de todos los jugadores. Hay que llamar a `dispose` al cerrar la escena. */
export class PlayerInput {
  readonly #keyboard: KeyboardMouse;
  readonly #commands = new DeviceCommands();

  constructor(canvas: HTMLCanvasElement) {
    this.#keyboard = new KeyboardMouse(window, canvas);
  }

  /** `camera` es el punto de la sala que se ve en la esquina de arriba a la izquierda. */
  readCommands(players: readonly PlayerState[], camera: Vector): SimulationCommand[] {
    const readings = [this.#keyboard.read(), ...readGamepads(navigator.getGamepads())];
    return this.#commands.read(readings, { players, camera });
  }

  dispose(): void {
    this.#keyboard.dispose();
  }
}
