import Phaser from 'phaser';
import type { RoomPiece } from '../../core/content/room-schema';
import { ambience, torchColor } from '../ambience/ambience';
import type { SpriteLibrary } from '../sprites/sprite-library';

/** La pieza de Tiled que se prende sola. */
export const TORCH = 'escenario/torch_mounted';
const FLAME = 'efectos/llama';
const GLOW = 'haces/antorcha';
export const TORCH_SPRITES: readonly string[] = [FLAME, GLOW];

// De su borde de abajo a donde nace la llama.
const FLAME_HEIGHT = 15;
const FRONT = 0.001;
// Respira despacio: un parpadeo rápido molestaría.
const BREATH = { seconds: 1.7, depth: 0.12 };

/** La llama de una antorcha y su luz, que cae sobre la pared y el piso y no tapa a nadie. */
export class TorchLight {
  readonly #sprites: SpriteLibrary;
  readonly #flame: Phaser.GameObjects.Image;
  readonly #glow: Phaser.GameObjects.Image;
  /** Cada una a su ritmo. */
  readonly #offset: number;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, { x, y, base = 0 }: RoomPiece) {
    this.#sprites = sprites;
    this.#offset = x / 100;
    const top = y - base - FLAME_HEIGHT;
    this.#glow = scene.add
      .image(x, top, GLOW)
      .setDepth(y + FRONT)
      .setTint(torchColor(ambience))
      .setBlendMode(Phaser.BlendModes.ADD);
    this.#flame = scene.add.image(x, top, FLAME).setDepth(y + 2 * FRONT);
    sprites.apply(this.#glow, GLOW);
    sprites.apply(this.#flame, FLAME);
  }

  update(seconds: number): void {
    const time = seconds + this.#offset;
    const wave = 0.5 - 0.5 * Math.cos((time / BREATH.seconds) * 2 * Math.PI);
    this.#glow.setAlpha(1 - BREATH.depth * wave);
    this.#flame.setFrame(this.#sprites.loopFrame(FLAME, time), false, false);
  }

  destroy(): void {
    this.#glow.destroy();
    this.#flame.destroy();
  }
}
