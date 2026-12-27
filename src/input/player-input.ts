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

  readCommands(players: readonly PlayerState[]): SimulationCommand[] {
    const readings = [this.#keyboard.read(), ...readGamepads(navigator.getGamepads())];
    return this.#commands.read(readings, players);
  }

  dispose(): void {
    this.#keyboard.dispose();
  }
}
