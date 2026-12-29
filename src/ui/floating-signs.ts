import type Phaser from 'phaser';
import type { Vector } from '../core/math/vector';
import type { PlayerId } from '../core/simulation/commands';
import type { SpriteLibrary } from '../game/sprites/sprite-library';
import { signCorner, signLook } from './sign-look';
import { SIGN_DEPTH } from './styles';
import { FONTS } from './text/bitmap-font';

// Por encima de la pieza marcada.
const ABOVE_FEET = 54;
/** Un renglón más arriba, para que se lean dos a la vez. */
export const SECOND_ROW = 18;

interface Look {
  tick: number;
  shout?: boolean;
  /** Si no, el del jugador. */
  color?: number;
}

interface Sign {
  label: Phaser.GameObjects.BitmapText;
  startedAt: number;
  shout: boolean;
}

/** Un cartel corto sobre la cabeza de cada jugador: qué agarró, que comió, o que subió su Streak. */
export class FloatingSigns {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #above: number;
  readonly #signs = new Map<PlayerId, Sign>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, row = 0) {
    this.#scene = scene;
    this.#sprites = sprites;
    this.#above = ABOVE_FEET + row;
  }

  /** Si ya había uno de ese jugador, lo reemplaza. */
  show(playerId: PlayerId, text: string, { tick, shout = false, color }: Look): void {
    this.#signs.get(playerId)?.label.destroy();
    const label = this.#scene.add
      .bitmapText(0, 0, FONTS.large, text)
      .setTint(color ?? this.#sprites.playerColor(playerId))
      .setDepth(SIGN_DEPTH);
    this.#signs.set(playerId, { label, startedAt: tick, shout });
  }

  /** `screen` es la parte de la sala que se ve, y `feetOf`, dónde pisa cada uno en la sala. */
  update(
    tick: number,
    screen: Vector & { width: number; height: number },
    feetOf: (id: PlayerId) => (Vector & { height: number }) | undefined,
  ): void {
    for (const [id, { label, startedAt, shout }] of this.#signs) {
      const look = signLook(tick - startedAt, shout);
      const feet = feetOf(id);
      if (!look || !feet) {
        label.destroy();
        this.#signs.delete(id);
        continue;
      }
      const bottom = { x: feet.x, y: feet.y - feet.height - this.#above - look.lift };
      label.setScale(look.scale);
      const { x, y } = signCorner(bottom, label, screen);
      label.setPosition(x, y).setAlpha(look.alpha);
    }
  }
}
