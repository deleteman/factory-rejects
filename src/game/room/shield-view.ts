import type Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import { playEffect } from '../effects/play-effect';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { flash, isFlashing } from './flash';

/** Dos hojas, con el cuerpo en el medio: lo que pasa por adelante de él, y lo que pasa por atrás. */
const FRONT_SPRITE = 'enemigos/escudo';
const BACK_SPRITE = 'enemigos/escudo-atras';
const SPARK_SPRITE = 'efectos/saw_spark';
export const SHIELD_SPRITES = [FRONT_SPRITE, BACK_SPRITE, SPARK_SPRITE];

const BESIDE_BODY = 0.0005;
/** Dónde salta la chispa: a cuánto del cuerpo, y a cuánto del piso. */
const SPARK = { distance: 27, height: 18, depth: 1 };

/** Cómo está el cuerpo que lo lleva. */
interface Carrier {
  facing: Vector;
  /** Dónde pisa, en la pantalla. */
  feet: Vector;
  depth: number;
  scale: Vector;
  tint: number;
}

function sparkAt({ facing, feet }: Carrier): Vector {
  return {
    x: feet.x + facing.x * SPARK.distance,
    y: feet.y + facing.y * SPARK.distance - SPARK.height,
  };
}

/** El escudo, que gira alrededor de quien lo lleva. */
export class ShieldView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #layers: { name: string; image: Phaser.GameObjects.Image; side: number }[];
  #carrier: Carrier | null = null;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
    this.#layers = [
      { name: BACK_SPRITE, side: -BESIDE_BODY },
      { name: FRONT_SPRITE, side: BESIDE_BODY },
    ].map(({ name, side }) => ({ name, side, image: scene.add.image(0, 0, name) }));
  }

  update(carrier: Carrier): void {
    this.#carrier = carrier;
    const { facing, feet, depth, scale, tint } = carrier;
    for (const { name, image, side } of this.#layers) {
      this.#sprites.apply(image, name, this.#sprites.weaponFrame(name, facing));
      image
        .setPosition(feet.x, feet.y)
        .setScale(scale.x, scale.y)
        .setDepth(depth + side);
      if (!isFlashing(image)) image.setTint(tint);
    }
  }

  /** Frenó un golpe. */
  block(): void {
    if (!this.#carrier) return;
    const { depth } = this.#carrier;
    for (const { image } of this.#layers) flash(image);
    playEffect(this.#scene, this.#sprites, {
      sprite: SPARK_SPRITE,
      position: sparkAt(this.#carrier),
      follow: () => this.#carrier && sparkAt(this.#carrier),
      scale: 1,
      variant: 0,
      depth: depth + SPARK.depth,
    });
  }

  destroy(): void {
    for (const { image } of this.#layers) image.destroy();
  }
}
