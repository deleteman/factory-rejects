import Phaser from 'phaser';
import { CHASSIS_NAMES, type ChassisName } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { directionName } from '../sprites/direction';
import { INK, SIDES } from './outline';

const spriteOf = (chassis: ChassisName) => `armas/${chassis}`;
export const WEAPON_SPRITES = CHASSIS_NAMES.map(spriteOf);

// Los dos bordes de los personajes: uno oscuro y, por fuera, el claro. El claro es el que traen sus
// hojas, que por ahora son todas del jugador 1.
const LIGHT = 0xbdeffc;
const LIGHT_SIDES = [
  ...SIDES.map(({ x, y }) => ({ x: x * 2, y: y * 2 })),
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
];
// Detrás de su personaje, pero delante de la sombra.
const BEHIND = 0.0005;
const LIGHT_BEHIND = 0.0007;
// Del centro del cuerpo al mango: el que tiene brazos la agarra, y a los demás les flota al lado.
const HELD_DISTANCE = 12;
const FLOATING_DISTANCE = 16;

/** El arma de un jugador, que gira alrededor de él, con el mismo borde que los personajes. */
export class WeaponView {
  readonly image: Phaser.GameObjects.Image;
  readonly #sprites: SpriteLibrary;
  readonly #distance: number;
  readonly #light: Phaser.GameObjects.Image[];
  readonly #dark: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, isHeld: boolean) {
    this.#sprites = sprites;
    this.#distance = isHeld ? HELD_DISTANCE : FLOATING_DISTANCE;
    const add = () => {
      const image = scene.add.image(0, 0, spriteOf('pistol'));
      sprites.apply(image, spriteOf('pistol'));
      return image;
    };
    const addTinted = (color: number) => () =>
      add().setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.#light = LIGHT_SIDES.map(addTinted(LIGHT));
    this.#dark = SIDES.map(addTinted(INK));
    this.image = add();
  }

  show(visible: boolean, alpha: number): void {
    for (const image of [this.image, ...this.#dark, ...this.#light]) {
      image.setVisible(visible).setAlpha(alpha);
    }
  }

  /** `hand` es el punto de la pantalla alrededor del que gira, y `depth`, la de su personaje. */
  update(chassis: ChassisName, facing: Vector, hand: Vector, depth: number): void {
    const sprite = spriteOf(chassis);
    const x = Math.round(hand.x + facing.x * this.#distance);
    const y = Math.round(hand.y + facing.y * this.#distance);
    const frame = this.#sprites.weaponFrame(sprite, facing);
    // De espaldas, el arma queda del otro lado del cuerpo.
    const ownDepth = directionName(facing).startsWith('arriba') ? depth - BEHIND : depth;
    const place = (image: Phaser.GameObjects.Image, offset: Vector, imageDepth: number) => {
      this.#sprites.apply(image, sprite, frame);
      image.setPosition(x + offset.x, y + offset.y).setDepth(imageDepth);
    };

    place(this.image, { x: 0, y: 0 }, ownDepth);
    SIDES.forEach((side, index) => {
      const image = this.#dark[index];
      if (image) place(image, side, ownDepth);
    });
    // Siempre detrás del cuerpo: así el arma y el personaje comparten un solo contorno claro.
    LIGHT_SIDES.forEach((side, index) => {
      const image = this.#light[index];
      if (image) place(image, side, depth - LIGHT_BEHIND);
    });
  }
}
