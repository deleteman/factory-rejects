import type Phaser from 'phaser';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';

const FRAME_SPRITE = 'marcos/barra';
const FILL_SPRITE = 'marcos/barra_relleno';
export const BAR_SPRITES: readonly string[] = [FRAME_SPRITE, FILL_SPRITE];
export const BAR_HEIGHT = 8;
const PADDING = 1;

/** Una barra que se llena de izquierda a derecha. `x` e `y` son su esquina de arriba a la izquierda. */
export class Bar {
  readonly #frame: Phaser.GameObjects.NineSlice;
  readonly #fill: Phaser.GameObjects.Image;
  readonly #left: number;
  readonly #width: number;

  constructor(
    parent: Phaser.GameObjects.Container,
    sprites: SpriteLibrary,
    { x, y, width, color }: { x: number; y: number; width: number; color: number },
  ) {
    this.#frame = sprites.addFrameTo(parent, FRAME_SPRITE, { x, y, width, height: BAR_HEIGHT });
    this.#left = x + PADDING;
    this.#width = width - 2 * PADDING;
    this.#fill = sprites
      .addTo(parent, FILL_SPRITE)
      .setY(y + BAR_HEIGHT / 2)
      .setTint(color);
  }

  /** `part` va de 0 a 1. Mientras quede algo, se ve al menos un píxel. */
  update(part: number): void {
    const width = Math.ceil(part * this.#width);
    this.#fill
      .setVisible(this.#frame.visible && width > 0)
      .setX(this.#left + width / 2)
      .setDisplaySize(width, BAR_HEIGHT - 2 * PADDING);
  }

  tint(color: number): this {
    this.#fill.setTint(color);
    return this;
  }

  setVisible(visible: boolean): void {
    this.#frame.setVisible(visible);
    this.#fill.setVisible(visible);
  }
}
