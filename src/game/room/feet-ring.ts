import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { PlayerId } from '../../core/simulation/commands';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { activeWeapon, cooldownTicks } from '../../core/simulation/weapons/weapons';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { COLORS } from '../../ui/styles';
import { ammoLook } from './ammo-look';
import { reloadFrame } from './reload-look';

const RING_SPRITE = 'hud/anillo';
const AMMO_SPRITE = 'hud/anillo_municion';
const RELOAD_SPRITE = 'hud/anillo_recarga';
export const FEET_RING_SPRITES: readonly string[] = [RING_SPRITE, AMMO_SPRITE, RELOAD_SPRITE];

// Encima de la sombra, y todavía detrás del personaje y de su arma.
const OVER_SHADOW = 0.0001;
// Lo que ya se gastó queda apenas marcado, para comparar.
const SPENT_ALPHA = 0.35;

/**
 * El óvalo de los pies, del color del jugador. La línea fina es la munición: se vacía con los tiros.
 * La gruesa lo recorre mientras el arma no puede disparar.
 */
export class FeetRing {
  readonly #ring: Phaser.GameObjects.Image;
  readonly #ammo: Phaser.GameObjects.Image;
  readonly #color: number;
  readonly #reload: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, id: PlayerId) {
    const color = sprites.playerColor(id);
    this.#color = color;
    const add = (name: string) => {
      const image = scene.add.image(0, 0, name).setTint(color);
      sprites.apply(image, name);
      return image;
    };
    this.#ring = add(RING_SPRITE).setAlpha(SPENT_ALPHA);
    this.#ammo = add(AMMO_SPRITE);
    this.#reload = add(RELOAD_SPRITE);
  }

  destroy(): void {
    for (const image of [this.#ring, this.#ammo, this.#reload]) image.destroy();
  }

  /** Va donde la sombra: en un salto, queda en el piso. */
  update(
    player: PlayerState,
    { x, y, depth }: Phaser.GameObjects.Image,
    { content, tick, visible }: { content: GameContent; tick: number; visible: boolean },
  ): void {
    const weapon = activeWeapon(player);
    const total = cooldownTicks(player.active, content);
    const frame = visible ? reloadFrame(weapon, total) : null;
    const ammo = ammoLook(weapon, content.chassis[player.active].shots, tick);
    const color = ammo.warning ? COLORS.warning : this.#color;
    this.#ring.setPosition(x, y).setDepth(depth + OVER_SHADOW);
    this.#ring.setVisible(visible).setTint(color);
    this.#ammo.setPosition(x, y).setDepth(depth + 2 * OVER_SHADOW);
    this.#ammo
      .setVisible(visible && ammo.frame !== null)
      .setFrame(ammo.frame ?? 0)
      .setTint(color);
    this.#reload.setPosition(x, y).setDepth(depth + 3 * OVER_SHADOW);
    this.#reload.setVisible(frame !== null).setFrame(frame ?? 0);
  }
}
