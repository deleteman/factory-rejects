import type Phaser from 'phaser';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { PIECE_ICONS } from '../icons';

const STEP = 12;

/** Las piezas de un arma del piso, en chico y en el orden en que se ejecutan. */
export class PieceRow {
  readonly #icons: readonly Phaser.GameObjects.Image[];

  constructor(
    scene: Phaser.Scene,
    sprites: SpriteLibrary,
    { pieces, depth }: { pieces: readonly string[]; depth: number },
  ) {
    this.#icons = pieces.map((piece) => {
      const icon = scene.add.image(0, 0, PIECE_ICONS.small).setDepth(depth).setVisible(false);
      sprites.apply(icon, PIECE_ICONS.small, sprites.namedFrame(PIECE_ICONS.small, piece));
      return icon;
    });
  }

  /** `x` es el medio de la fila. */
  update({ x, y, visible }: { x: number; y: number; visible: boolean }): void {
    const left = x - ((this.#icons.length - 1) * STEP) / 2;
    this.#icons.forEach((icon, index) => {
      icon.setPosition(left + index * STEP, y).setVisible(visible);
    });
  }

  destroy(): void {
    for (const icon of this.#icons) icon.destroy();
  }
}
