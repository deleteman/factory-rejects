import Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { KeptPieceState } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';
import { PIECE_ICONS } from '../../ui/icons';
import type { SpriteLibrary } from '../sprites/sprite-library';

// La estela es del color de quien se la va a comer. Adelante va el ícono de la pieza.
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
  readonly #lights: Phaser.GameObjects.Image[] = [];
  readonly #icons: Phaser.GameObjects.Image[] = [];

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
    let flying = 0;
    for (const { playerId, piece, from, height, ticks } of kept) {
      const player = mouthOf(playerId);
      if (!player) continue;
      const start = { x: from.x, y: from.y - height - players.handHeight };
      const end = { x: player.x, y: player.y - player.height - players.handHeight };
      const positionAt = (delay: number): Vector => {
        const progress = Math.max(0, ticks / total - delay);
        // Arranca despacio y llega rápido, como un mordisco.
        const eased = progress * progress;
        return {
          x: start.x + (end.x - start.x) * eased,
          y: start.y + (end.y - start.y) * eased - CURVE * 4 * eased * (1 - eased),
        };
      };
      const icon = positionAt(0);
      this.#iconAt(flying)
        .setPosition(Math.round(icon.x), Math.round(icon.y))
        .setFrame(this.#sprites.namedFrame(PIECE_ICONS.large, piece))
        .setVisible(true);
      for (let copy = 0; copy < TRAIL; copy++) {
        const { x, y } = positionAt(copy * TRAIL_GAP);
        const strength = 1 - copy / TRAIL;
        this.#lightAt(flying * TRAIL + copy)
          .setPosition(x, y)
          .setScale(SIZE.x * strength, SIZE.y * strength)
          .setTint(this.#sprites.playerColor(playerId))
          .setVisible(true);
      }
      flying++;
    }
    const spare = [...this.#icons.slice(flying), ...this.#lights.slice(flying * TRAIL)];
    for (const image of spare) image.setVisible(false);
  }

  #iconAt(index: number): Phaser.GameObjects.Image {
    const existing = this.#icons[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, PIECE_ICONS.large).setDepth(DEPTH + 1);
    this.#sprites.apply(image, PIECE_ICONS.large);
    this.#icons.push(image);
    return image;
  }

  #lightAt(index: number): Phaser.GameObjects.Image {
    const existing = this.#lights[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, LIGHT_SPRITE).setDepth(DEPTH);
    this.#sprites.apply(image, LIGHT_SPRITE);
    this.#lights.push(image.setBlendMode(Phaser.BlendModes.ADD));
    return image;
  }
}
