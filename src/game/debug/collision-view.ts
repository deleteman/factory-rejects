import type Phaser from 'phaser';
import type { SimulationRunner } from '../loop/simulation-runner';

const ABOVE_EVERYTHING = 1_000_000;
const BODY_COLOR = 0x00ff88;
const ROOM_COLOR = 0xff3366;

/** Dibuja lo que choca: el cuerpo de cada jugador y los límites de la sala. */
export class CollisionView {
  visible = false;
  readonly #graphics: Phaser.GameObjects.Graphics;
  readonly #runner: SimulationRunner;

  constructor(scene: Phaser.Scene, runner: SimulationRunner) {
    this.#runner = runner;
    this.#graphics = scene.add.graphics().setDepth(ABOVE_EVERYTHING);
  }

  update(): void {
    this.#graphics.clear();
    if (!this.visible) return;
    const { players, testRoom } = this.#runner.content;
    this.#graphics.lineStyle(1, ROOM_COLOR);
    this.#graphics.strokeRect(0.5, 0.5, testRoom.width - 1, testRoom.height - 1);
    this.#graphics.lineStyle(1, BODY_COLOR);
    for (const { id } of this.#runner.state.players) {
      const position = this.#runner.drawPosition(id);
      if (position) this.#graphics.strokeCircle(position.x, position.y, players.bodyRadius);
    }
  }
}
