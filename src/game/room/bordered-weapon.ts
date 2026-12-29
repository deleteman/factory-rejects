import Phaser from 'phaser';
import { CHASSIS_NAMES, type ChassisName } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { INK, SIDES } from './outline';

const spriteOf = (chassis: ChassisName) => `armas/${chassis}`;
export const WEAPON_SPRITES = CHASSIS_NAMES.map(spriteOf);

const LIGHT_SIDES = [
  ...SIDES.map(({ x, y }) => ({ x: x * 2, y: y * 2 })),
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
];

/** Un arma con los bordes que su PNG no trae: uno oscuro y, por fuera, uno claro. */
export class BorderedWeapon {
  readonly image: Phaser.GameObjects.Image;
  readonly #sprites: SpriteLibrary;
  readonly #light: Phaser.GameObjects.Image[];
  readonly #dark: Phaser.GameObjects.Image[];

  /** Sin `light` no lleva borde claro: es la de un enemigo. */
  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, light: number | null) {
    this.#sprites = sprites;
    const add = () => {
      const image = scene.add.image(0, 0, spriteOf('pistol'));
      sprites.apply(image, spriteOf('pistol'));
      return image;
    };
    const addTinted = (color: number) => () =>
      add().setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.#light = light === null ? [] : LIGHT_SIDES.map(addTinted(light));
    this.#dark = SIDES.map(addTinted(INK));
    this.image = add();
  }

  /** El borde claro va en su propia profundidad, para compartir contorno con quien la lleva. */
  place(
    chassis: ChassisName,
    facing: Vector,
    { x, y, depth, lightDepth }: Vector & { depth: number; lightDepth: number },
  ): void {
    const sprite = spriteOf(chassis);
    const frame = this.#sprites.weaponFrame(sprite, facing);
    const placeAll = (
      images: readonly Phaser.GameObjects.Image[],
      offsets: readonly Vector[],
      imageDepth: number,
    ) => {
      images.forEach((image, index) => {
        const offset = offsets[index] ?? { x: 0, y: 0 };
        this.#sprites.apply(image, sprite, frame);
        image.setPosition(x + offset.x, y + offset.y).setDepth(imageDepth);
      });
    };
    placeAll([this.image], [], depth);
    placeAll(this.#dark, SIDES, depth);
    placeAll(this.#light, LIGHT_SIDES, lightDepth);
  }

  show(visible: boolean, alpha: number): void {
    for (const image of this.#images) image.setVisible(visible).setAlpha(alpha);
  }

  destroy(): void {
    for (const image of this.#images) image.destroy();
  }

  get #images(): Phaser.GameObjects.Image[] {
    return [this.image, ...this.#dark, ...this.#light];
  }
}
