import type Phaser from 'phaser';
import { roomObstacles } from '../../core/collision/room-solids';
import type { SimulationRunner } from '../loop/simulation-runner';

const ABOVE_EVERYTHING = 1_000_000;
const BODY_COLOR = 0x00ff88;
const ROOM_COLOR = 0xff3366;

/** Dibuja lo que choca: el cuerpo de cada jugador y cada Rat, las piezas y los límites de la sala. */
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
    const { room, content } = this.#runner;
    this.#graphics.lineStyle(1, ROOM_COLOR);
    this.#graphics.strokeRect(0.5, 0.5, room.width - 1, room.height - 1);
    for (const { x, y, width, height } of roomObstacles(room, 0).solids) {
      this.#graphics.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
    }
    this.#graphics.lineStyle(1, BODY_COLOR);
    const { bodyRadius } = content.enemies.rat;
    for (const rat of this.#runner.state.rats.alive) {
      const { x, y } = this.#runner.drawRat(rat);
      this.#graphics.strokeCircle(x, y, bodyRadius);
    }
    for (const { id } of this.#runner.state.players) {
      const position = this.#runner.drawPosition(id);
      if (position) this.#graphics.strokeCircle(position.x, position.y, content.players.bodyRadius);
    }
  }
}
