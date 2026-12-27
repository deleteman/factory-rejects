import Phaser from 'phaser';
import type { Rect } from '../../core/collision/collision';

const PLAYER_COLOR = 0xb8d8e8;
const ALPHA = 0.55;
// Encima de toda la sala, y debajo del panel de depuración.
const DEPTH = 100_000;

/** Muestra en un solo color los pedazos tapados de un personaje. */
export class Silhouette {
  readonly #scene: Phaser.Scene;
  readonly #color: number;
  readonly #pieces: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, color = PLAYER_COLOR) {
    this.#scene = scene;
    this.#color = color;
  }

  /** Copia la pose de `body` y deja ver solo esas partes, que van en píxeles de la sala. */
  show(body: Phaser.GameObjects.Image, parts: readonly Rect[]): void {
    for (const [index, part] of parts.entries()) this.#place(this.#pieceAt(index), body, part);
    for (const piece of this.#pieces.slice(parts.length)) piece.setVisible(false);
  }

  destroy(): void {
    for (const piece of this.#pieces) piece.destroy();
  }

  #pieceAt(index: number): Phaser.GameObjects.Image {
    const existing = this.#pieces[index];
    if (existing) return existing;
    const piece = this.#scene.add.image(0, 0, '__DEFAULT');
    piece.setTint(this.#color).setTintMode(Phaser.TintModes.FILL).setAlpha(ALPHA).setDepth(DEPTH);
    this.#pieces.push(piece);
    return piece;
  }

  #place(piece: Phaser.GameObjects.Image, body: Phaser.GameObjects.Image, part: Rect): void {
    const { scaleX, scaleY } = body;
    const corner = body.getTopLeft();
    piece
      .setTexture(body.texture.key, body.frame.name)
      .setOrigin(body.originX, body.originY)
      .setPosition(body.x, body.y)
      .setScale(scaleX, scaleY)
      .setCrop(
        (part.x - corner.x) / scaleX,
        (part.y - corner.y) / scaleY,
        part.width / scaleX,
        part.height / scaleY,
      )
      .setVisible(true);
  }
}
