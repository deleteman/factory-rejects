import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { PlayerId } from '../../core/simulation/commands';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { activeWeapon, cooldownTicks } from '../../core/simulation/weapons/weapons';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { reloadFrame } from './reload-look';

const RING_SPRITE = 'hud/anillo';
const RELOAD_SPRITE = 'hud/anillo_recarga';
export const FEET_RING_SPRITES: readonly string[] = [RING_SPRITE, RELOAD_SPRITE];

// Encima de la sombra, y todavía detrás del personaje y de su arma.
const OVER_SHADOW = 0.0001;

/** El óvalo de los pies, del color del jugador, con una línea gruesa que lo recorre mientras el arma no puede disparar. */
export class FeetRing {
  readonly #ring: Phaser.GameObjects.Image;
  readonly #reload: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, id: PlayerId) {
    const color = sprites.playerColor(id);
    const add = (name: string) => {
      const image = scene.add.image(0, 0, name).setTint(color);
      sprites.apply(image, name);
      return image;
    };
    this.#ring = add(RING_SPRITE);
    this.#reload = add(RELOAD_SPRITE);
  }

  /** Va donde la sombra: en un salto, queda en el piso. */
  update(
    player: PlayerState,
    { x, y, depth }: Phaser.GameObjects.Image,
    { content, visible }: { content: GameContent; visible: boolean },
  ): void {
    const total = cooldownTicks(player.active, content);
    const frame = visible ? reloadFrame(activeWeapon(player), total) : null;
    this.#ring.setPosition(x, y).setDepth(depth + OVER_SHADOW);
    this.#ring.setVisible(visible);
    this.#reload.setPosition(x, y).setDepth(depth + 2 * OVER_SHADOW);
    this.#reload.setVisible(frame !== null).setFrame(frame ?? 0);
  }
}
