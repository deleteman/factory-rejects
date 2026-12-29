import type Phaser from 'phaser';
import type { ChassisName } from '../core/content/schemas';
import type { Vector } from '../core/math/vector';
import type { PlayerId } from '../core/simulation/commands';
import type { SpriteLibrary } from '../game/sprites/sprite-library';
import { pickupLook, signCorner } from './pickup-look';
import { SIGN_DEPTH } from './styles';
import { FONTS } from './text/bitmap-font';
import type { Texts } from './text/texts';

// Por encima de la pieza marcada.
const ABOVE_FEET = 54;

interface Sign {
  label: Phaser.GameObjects.BitmapText;
  startedAt: number;
}

/** Qué arma agarró cada uno, con su color, para que todos vean quién se la llevó. */
export class PickupSigns {
  readonly #scene: Phaser.Scene;
  readonly #kit: { sprites: SpriteLibrary; texts: Texts };
  readonly #signs = new Map<PlayerId, Sign>();

  constructor(scene: Phaser.Scene, kit: { sprites: SpriteLibrary; texts: Texts }) {
    this.#scene = scene;
    this.#kit = kit;
  }

  /** Si ya había uno de ese jugador, lo reemplaza. */
  show(playerId: PlayerId, chassis: ChassisName, tick: number): void {
    const { sprites, texts } = this.#kit;
    this.#signs.get(playerId)?.label.destroy();
    const label = this.#scene.add
      .bitmapText(0, 0, FONTS.large, texts.text(`chassis.${chassis}`))
      .setTint(sprites.playerColor(playerId))
      .setDepth(SIGN_DEPTH);
    this.#signs.set(playerId, { label, startedAt: tick });
  }

  /** `screen` es la parte de la sala que se ve, y `feetOf`, dónde pisa cada uno en la sala. */
  update(
    tick: number,
    screen: Vector & { width: number; height: number },
    feetOf: (id: PlayerId) => (Vector & { height: number }) | undefined,
  ): void {
    for (const [id, { label, startedAt }] of this.#signs) {
      const look = pickupLook(tick - startedAt);
      const feet = feetOf(id);
      if (!look || !feet) {
        label.destroy();
        this.#signs.delete(id);
        continue;
      }
      const bottom = { x: feet.x, y: feet.y - feet.height - ABOVE_FEET - look.lift };
      const { x, y } = signCorner(bottom, label, screen);
      label.setPosition(x, y).setAlpha(look.alpha);
    }
  }
}
