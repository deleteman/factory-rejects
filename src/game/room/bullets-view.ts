import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { BulletState } from '../../core/simulation/simulation-state';
import type { SpriteLibrary } from '../sprites/sprite-library';

export const NAIL_SPRITE = 'balas/nail';

// Recién disparado, queda tapado por el arma y por quien lo tiró.
const BEHIND_SHOOTER = 0.01;

/** Dibuja los clavos. Las imágenes se reutilizan: nunca hay más que las que volaron a la vez. */
export class BulletsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #images: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    bullets: readonly BulletState[],
    { players, room }: GameContent,
    drawPosition: (bullet: BulletState) => Vector,
  ): void {
    for (const [index, bullet] of bullets.entries()) {
      const { x, y } = drawPosition(bullet);
      const { velocity, height, overCovers } = bullet;
      this.#imageAt(index)
        .setPosition(x, y - height - players.handHeight)
        .setRotation(Math.atan2(velocity.y, velocity.x))
        // Los hechos desde arriba vuelan sobre las coberturas: nada de la sala los tapa.
        .setDepth(overCovers ? y + room.height : y - BEHIND_SHOOTER)
        .setVisible(true);
    }
    for (const image of this.#images.slice(bullets.length)) image.setVisible(false);
  }

  #imageAt(index: number): Phaser.GameObjects.Image {
    const existing = this.#images[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, NAIL_SPRITE);
    this.#sprites.apply(image, NAIL_SPRITE);
    this.#images.push(image);
    return image;
  }
}
