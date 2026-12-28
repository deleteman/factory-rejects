import type Phaser from 'phaser';
import { WEAK_NAIL } from '../../core/chain/chain';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { BulletState, SimulationState } from '../../core/simulation/simulation-state';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import type { SpriteLibrary } from '../sprites/sprite-library';

const NAIL_SPRITE = 'balas/nail';

/** Cada proyectil se llama igual que su PNG. El clavo débil no tiene uno propio. */
const spriteOf = (piece: string) => (piece === WEAK_NAIL ? NAIL_SPRITE : `balas/${piece}`);

/** Los que puede disparar alguien, para cargarlos antes de empezar. */
export function bulletSprites({ pieces }: GameContent): string[] {
  const projectiles = Object.keys(pieces).filter((name) => pieces[name]?.type === 'projectile');
  return [...new Set([WEAK_NAIL, ...projectiles].map(spriteOf))];
}

// Recién disparado, queda tapado por el arma y por quien lo tiró.
const BEHIND_SHOOTER = 0.01;

/** Dibuja los tiros. Las imágenes se reutilizan: nunca hay más que las que volaron a la vez. */
export class BulletsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #images: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    { tick, bullets, shots }: SimulationState,
    { players, room }: GameContent,
    drawPosition: (bullet: BulletState) => Vector,
  ): void {
    const plans = new Map(shots.active.map(({ id, plan }) => [id, plan]));
    for (const [index, bullet] of bullets.entries()) {
      const { piece = WEAK_NAIL, sizeFactor = 1 } = plans.get(bullet.shot)?.[bullet.step] ?? {};
      const sprite = spriteOf(piece);
      const { x, y } = drawPosition(bullet);
      const { velocity, height, overCovers } = bullet;
      const image = this.#imageAt(index);
      this.#sprites.apply(image, sprite, this.#sprites.loopFrame(sprite, tick / TICKS_PER_SECOND));
      image
        .setScale(sizeFactor)
        .setPosition(x, y - height - players.handHeight)
        .setRotation(Math.atan2(velocity.y, velocity.x))
        // Los hechos desde arriba vuelan sobre las coberturas: nada de la sala los tapa.
        .setDepth(overCovers ? y + room.height : y - BEHIND_SHOOTER)
        .setVisible(true);
    }
    for (const image of this.#images.slice(bullets.length)) image.setVisible(false);
  }

  #imageAt(index: number): Phaser.GameObjects.Image {
    const existing = this.#images[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, NAIL_SPRITE);
    this.#images.push(image);
    return image;
  }
}
