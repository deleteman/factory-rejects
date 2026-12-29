import Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { KeptPieceState } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';
import type { SpriteLibrary } from '../sprites/sprite-library';

// Provisorio, hasta que la pieza tenga su ícono: una luz del color de quien se la va a comer.
const LIGHT_SPRITE = 'haces/luz';
const SIZE = { x: 0.35, y: 0.55 };
const TRAIL = 5;
const TRAIL_GAP = 0.035;
const CURVE = 46;
// Encima de toda la sala: hay que poder seguirla.
const DEPTH = 90_000;

/** Las piezas marcadas, que vuelan en curva desde la explosión hasta la boca de su monstruo. */
export class KeptPiecesView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #images: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    kept: readonly KeptPieceState[],
    { throwing, players }: GameContent,
    mouthOf: (id: PlayerId) => (Vector & { height: number }) | undefined,
  ): void {
    const total = secondsToTicks(throwing.returnDuration);
    let used = 0;
    for (const { playerId, from, height, ticks } of kept) {
      const player = mouthOf(playerId);
      if (!player) continue;
      const start = { x: from.x, y: from.y - height - players.handHeight };
      const end = { x: player.x, y: player.y - player.height - players.handHeight };
      for (let copy = 0; copy < TRAIL; copy++) {
        const progress = Math.max(0, ticks / total - copy * TRAIL_GAP);
        // Arranca despacio y llega rápido, como un mordisco.
        const eased = progress * progress;
        const strength = 1 - copy / TRAIL;
        this.#imageAt(used++)
          .setPosition(
            start.x + (end.x - start.x) * eased,
            start.y + (end.y - start.y) * eased - CURVE * 4 * eased * (1 - eased),
          )
          .setScale(SIZE.x * strength, SIZE.y * strength)
          .setTint(this.#sprites.playerColor(playerId))
          .setVisible(true);
      }
    }
    for (const image of this.#images.slice(used)) image.setVisible(false);
  }

  #imageAt(index: number): Phaser.GameObjects.Image {
    const existing = this.#images[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, LIGHT_SPRITE).setDepth(DEPTH);
    this.#sprites.apply(image, LIGHT_SPRITE);
    this.#images.push(image.setBlendMode(Phaser.BlendModes.ADD));
    return image;
  }
}
