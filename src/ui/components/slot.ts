import type Phaser from 'phaser';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { PIECE_ICONS } from '../icons';
import { DIMMED_ALPHA } from '../styles';

export const SLOT_SPRITE = 'marcos/slot';
export const SLOT_SIZE = 24;
// La marcada también se levanta: así no depende solo del color.
const MARKED_LIFT = 2;

export interface SlotLook {
  piece: string | null;
  /** Cuál de los cuadros de `marcos/slot`. */
  frame: 'vacio' | 'pieza' | 'marcada' | 'proximo';
  dimmed: boolean;
}

/**
 * El lugar de una pieza: su marco, y el ícono si tiene una. `x` e `y` son su centro, y `color` es el
 * del jugador, que lleva el próximo a llenarse.
 */
export class Slot {
  readonly #sprites: SpriteLibrary;
  readonly #y: number;
  readonly #color: number;
  readonly #frame: Phaser.GameObjects.Image;
  readonly #icon: Phaser.GameObjects.Image;

  constructor(
    parent: Phaser.GameObjects.Container,
    sprites: SpriteLibrary,
    { x, y, color }: { x: number; y: number; color: number },
  ) {
    this.#sprites = sprites;
    this.#y = y;
    this.#color = color;
    this.#frame = sprites.addTo(parent, SLOT_SPRITE).setPosition(x, y);
    this.#icon = sprites.addTo(parent, PIECE_ICONS.large).setPosition(x, y);
  }

  /** Sin nada para mostrar, no se ve. */
  update(look: SlotLook | undefined): void {
    this.#frame.setVisible(look !== undefined);
    this.#icon.setVisible(look !== undefined && look.piece !== null);
    if (!look) return;
    const y = this.#y - (look.frame === 'marcada' ? MARKED_LIFT : 0);
    this.#frame
      .setY(y)
      .setFrame(this.#sprites.namedFrame(SLOT_SPRITE, look.frame))
      .setTint(look.frame === 'proximo' ? this.#color : 0xffffff);
    if (look.piece === null) return;
    this.#icon
      .setY(y)
      .setFrame(this.#sprites.namedFrame(PIECE_ICONS.large, look.piece))
      .setAlpha(look.dimmed ? DIMMED_ALPHA : 1);
  }
}
