import Phaser from 'phaser';
import type { SpriteLibrary } from '../sprites/sprite-library';

const BEAM_SPRITE = 'haces/haz';
const RING_SPRITE = 'haces/anillo';
const FLOOR_SPRITE = 'haces/luz';
export const BEAM_SPRITES: readonly string[] = [BEAM_SPRITE, RING_SPRITE, FLOOR_SPRITE];

const RISE_TICKS = 14;
// Por encima de lo que se agarra, para contarlos de un vistazo.
const FIRST_RING = 34;
const RING_GAP = 10;
const OVER_BEAM = 0.0001;
// El haz respira apenas, sin apagarse nunca.
const BREATH = { ticks: 120, depth: 0.12 };

interface BeamPlace {
  /** El pie del haz en la pantalla. */
  x: number;
  y: number;
  /** Detrás de lo que alumbra. */
  depth: number;
  /** La de su sombra. */
  floorDepth: number;
  /** Hace cuántos pasos que se levanta. */
  age: number;
}

/** La luz de algo que se puede agarrar. Cada anillo se cuenta: en un arma, son sus piezas. */
export class DropBeam {
  readonly #beam: Phaser.GameObjects.Image;
  readonly #floor: Phaser.GameObjects.Image;
  readonly #rings: Phaser.GameObjects.Image[];
  /** 1 es el de un arma. */
  readonly #height: number;

  constructor(
    scene: Phaser.Scene,
    sprites: SpriteLibrary,
    { color, rings, height = 1 }: { color: number; rings: number; height?: number },
  ) {
    this.#height = height;
    const add = (name: string) => {
      const image = scene.add.image(0, 0, name).setTint(color).setVisible(false);
      sprites.apply(image, name);
      return image.setBlendMode(Phaser.BlendModes.ADD);
    };
    this.#floor = add(FLOOR_SPRITE);
    this.#beam = add(BEAM_SPRITE);
    this.#rings = Array.from({ length: rings }, () => add(RING_SPRITE));
  }

  /** Lo que mide desde el piso hasta su anillo más alto. */
  get top(): number {
    return FIRST_RING + RING_GAP * (this.#rings.length - 1);
  }

  /** Si terminó de levantarse. */
  static isUp(age: number): boolean {
    return age >= RISE_TICKS;
  }

  update({ x, y, depth, floorDepth, age }: BeamPlace): void {
    const rise = Math.min(1, age / RISE_TICKS);
    const visible = rise > 0;
    const breath = 1 - BREATH.depth * (0.5 - 0.5 * Math.cos((age / BREATH.ticks) * 2 * Math.PI));
    this.#beam
      .setPosition(x, y)
      .setDepth(depth)
      .setScale(1, rise * this.#height)
      .setAlpha(breath);
    this.#floor.setPosition(x, y).setDepth(floorDepth).setScale(rise).setAlpha(breath);
    this.#rings.forEach((ring, index) => {
      const up = Math.round((FIRST_RING + RING_GAP * index) * rise);
      ring.setPosition(x, y - up).setDepth(depth + OVER_BEAM);
    });
    for (const image of [this.#beam, this.#floor, ...this.#rings]) image.setVisible(visible);
  }

  destroy(): void {
    for (const image of [this.#beam, this.#floor, ...this.#rings]) image.destroy();
  }
}
