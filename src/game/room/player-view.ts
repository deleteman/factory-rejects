import type Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import { directionName } from '../sprites/direction';
import type { SpriteLibrary } from '../sprites/sprite-library';

// El prototipo tiene dos personajes. Elegir con quién se juega llega en la fase 10.
const CHARACTERS = ['personajes/jitters', 'personajes/tantrum'] as const;

export const CHARACTER_SPRITES: readonly string[] = CHARACTERS;

/** Lo que se ve de un jugador: el cuerpo y, si tiene, la capa de brazos encima. */
export class PlayerView {
  readonly #sprites: SpriteLibrary;
  readonly #layers: { name: string; image: Phaser.GameObjects.Image }[];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, id: PlayerId) {
    this.#sprites = sprites;
    const character = CHARACTERS[id % CHARACTERS.length] ?? CHARACTERS[0];
    this.#layers = sprites.layersOf(character).map((name) => {
      const image = scene.add.image(0, 0, name);
      sprites.apply(image, name);
      return { name, image };
    });
  }

  update(position: Vector, facing: Vector): void {
    const direction = directionName(facing);
    for (const { name, image } of this.#layers) {
      image.setFrame(this.#sprites.idleFrame(name, direction));
      // El que está más abajo en la pantalla está más cerca, y tapa a los demás.
      image.setPosition(position.x, position.y).setDepth(position.y);
    }
  }
}
