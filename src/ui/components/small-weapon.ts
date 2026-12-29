import type Phaser from 'phaser';
import { WEAPON_SLOTS, type ChassisName } from '../../core/content/schemas';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { CHASSIS_ICONS, PIECE_ICONS } from '../icons';
import { DIMMED_ALPHA } from '../styles';

const FIRST_PIECE = 16;
const PIECE_STEP = 12;

/** Un arma guardada, en chico: su chasis y sus piezas. `x` e `y` son el centro de su chasis. */
export class SmallWeapon {
  readonly #sprites: SpriteLibrary;
  readonly #chassis: Phaser.GameObjects.Image;
  readonly #pieces: readonly Phaser.GameObjects.Image[];

  constructor(
    parent: Phaser.GameObjects.Container,
    sprites: SpriteLibrary,
    { x, y }: { x: number; y: number },
  ) {
    this.#sprites = sprites;
    this.#chassis = sprites.addTo(parent, CHASSIS_ICONS).setPosition(x, y);
    this.#pieces = Array.from({ length: WEAPON_SLOTS }, (_, index) =>
      sprites.addTo(parent, PIECE_ICONS.small).setPosition(x + FIRST_PIECE + index * PIECE_STEP, y),
    );
  }

  /** Sin piezas es una que no tiene: queda su lugar, apagado. */
  update(chassis: ChassisName, pieces: readonly string[] | null): void {
    this.#chassis
      .setFrame(this.#sprites.namedFrame(CHASSIS_ICONS, chassis))
      .setAlpha(pieces ? 1 : DIMMED_ALPHA);
    this.#pieces.forEach((image, index) => {
      const piece = pieces?.[index];
      image.setVisible(piece !== undefined);
      if (piece !== undefined) image.setFrame(this.#sprites.namedFrame(PIECE_ICONS.small, piece));
    });
  }
}
