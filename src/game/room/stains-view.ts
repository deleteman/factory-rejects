import Phaser from 'phaser';
import type { Room } from '../../core/content/room-schema';
import type { Vector } from '../../core/math/vector';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { isOnFloor } from './is-on-floor';
import { STAIN_DEPTH } from './room-depth';

// Con más, el piso deja de leerse. Al pasar el tope se va la más vieja.
const MAX_STAINS = 40;
const REST_MS = 2500;
const FADE_MS = 1500;
// Más chicas y apagadas que un charco: no hacen nada, y no se tienen que confundir.
const SCALE = 0.7;
const ALPHA = 0.45;

interface Stain {
  sprite: string;
  /** En la pantalla. */
  position: Vector;
  size: number;
}

/** Las manchas que dejan los tiros en el piso. No hacen nada, y se borran solas. */
export class StainsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  /** De la más vieja a la más nueva. */
  #images: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  add({ sprite, position, size }: Stain, room: Room): void {
    if (!isOnFloor(position, room)) return;
    const oldest = this.#images.length >= MAX_STAINS ? this.#images[0] : undefined;
    if (oldest) this.#remove(oldest);
    const image = this.#scene.add
      .image(Math.round(position.x), Math.round(position.y), sprite)
      .setScale(size * SCALE)
      .setAlpha(ALPHA)
      .setDepth(STAIN_DEPTH);
    this.#sprites.apply(image, sprite, Phaser.Math.Between(0, this.#sprites.variants(sprite) - 1));
    this.#images.push(image);
    this.#scene.tweens.add({
      targets: image,
      alpha: 0,
      delay: REST_MS,
      duration: FADE_MS,
      onComplete: () => {
        this.#remove(image);
      },
    });
  }

  clear(): void {
    for (const image of [...this.#images]) this.#remove(image);
  }

  #remove(image: Phaser.GameObjects.Image): void {
    this.#images = this.#images.filter((other) => other !== image);
    this.#scene.tweens.killTweensOf(image);
    image.destroy();
  }
}
