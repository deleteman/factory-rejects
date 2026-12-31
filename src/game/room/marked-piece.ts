import Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import { PIECE_ICONS } from '../../ui/icons';
import { SIGN_DEPTH } from '../../ui/styles';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { SIDES } from './outline';

const ABOVE_FEET = 48;
// Al elegir otra, cae de un poquito más arriba: así se nota aunque no se la mire.
const DROP = { height: 5, ticks: 7 };
const BORDER = 0xffffff;

/**
 * La pieza marcada, chiquita sobre la cabeza, para no sacar la vista de la pelea. Lleva un borde
 * blanco, como el marco que tiene en el panel.
 */
export class MarkedPiece {
  readonly #sprites: SpriteLibrary;
  readonly #layers: readonly { image: Phaser.GameObjects.Image; offset: Vector }[];
  #shown: string | undefined;
  #changedAt = 0;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#sprites = sprites;
    const add = (offset: Vector) => {
      const image = scene.add.image(0, 0, PIECE_ICONS.small).setDepth(SIGN_DEPTH);
      sprites.apply(image, PIECE_ICONS.small);
      return { image: image.setVisible(false), offset };
    };
    const border = SIDES.map(add);
    for (const { image } of border) image.setTint(BORDER).setTintMode(Phaser.TintModes.FILL);
    this.#layers = [...border, add({ x: 0, y: 0 })];
  }

  destroy(): void {
    for (const { image } of this.#layers) image.destroy();
  }

  /** `feet` es dónde pisa en la pantalla, contando el salto. */
  update(piece: string | undefined, feet: Vector, tick: number): void {
    if (piece !== this.#shown) this.#changedAt = tick;
    this.#shown = piece;
    const left = Math.max(0, 1 - (tick - this.#changedAt) / DROP.ticks);
    const y = Math.round(feet.y - ABOVE_FEET - DROP.height * left);
    for (const { image, offset } of this.#layers) {
      image.setVisible(piece !== undefined).setPosition(feet.x + offset.x, y + offset.y);
      if (piece !== undefined) image.setFrame(this.#sprites.namedFrame(PIECE_ICONS.small, piece));
    }
  }
}
