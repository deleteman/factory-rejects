import type Phaser from 'phaser';
import { WEAK_NAIL } from '../../core/chain/chain';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { BulletState, SimulationState } from '../../core/simulation/simulation-state';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { trailLength, trailStart, type TrailStart } from './bullet-trail';

const NAIL_SPRITE = 'balas/nail';
/** Del color de quien tiró: el tiro dice qué pieza es, y la estela, de quién. */
const TRAIL_SPRITE = 'balas/estela';
const GLOW_SPRITE = 'balas/brillo';
/** Cuántos píxeles asoma el brillo alrededor del tiro, sumando los dos lados. */
const GLOW_MARGIN = 16;

/** Cada proyectil se llama igual que su PNG. El clavo débil no tiene uno propio. */
const spriteOf = (piece: string) => (piece === WEAK_NAIL ? NAIL_SPRITE : `balas/${piece}`);

/** Los que puede disparar alguien, para cargarlos antes de empezar. */
export function bulletSprites({ pieces }: GameContent): string[] {
  const projectiles = Object.keys(pieces).filter((name) => pieces[name]?.type === 'projectile');
  return [...new Set([TRAIL_SPRITE, GLOW_SPRITE, ...[WEAK_NAIL, ...projectiles].map(spriteOf)])];
}

// Recién disparado, queda tapado por el arma y por quien lo tiró.
const BEHIND_SHOOTER = 0.01;
const BEHIND_BULLET = 0.001;

/** Dibuja los tiros. Las imágenes se reutilizan: nunca hay más que las que volaron a la vez. */
export class BulletsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #images: Phaser.GameObjects.Image[] = [];
  readonly #trails: Phaser.GameObjects.Image[] = [];
  readonly #glows: Phaser.GameObjects.Image[] = [];
  readonly #starts = new WeakMap<BulletState, TrailStart>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    { tick, bullets, shots }: SimulationState,
    { players, room }: GameContent,
    drawPosition: (bullet: BulletState) => Vector,
  ): void {
    const active = new Map(shots.active.map((shot) => [shot.id, shot]));
    for (const [index, bullet] of bullets.entries()) {
      const shot = active.get(bullet.shot);
      const { piece = WEAK_NAIL, sizeFactor = 1 } = shot?.plan[bullet.step] ?? {};
      const sprite = spriteOf(piece);
      const { x, y } = drawPosition(bullet);
      const { velocity, height, overCovers } = bullet;
      const image = this.#imageAt(this.#images, index, NAIL_SPRITE);
      this.#sprites.apply(image, sprite, this.#sprites.loopFrame(sprite, tick / TICKS_PER_SECOND));
      image
        .setScale(sizeFactor)
        .setPosition(x, y - height - players.handHeight)
        .setRotation(Math.atan2(velocity.y, velocity.x))
        // Los hechos desde arriba vuelan sobre las coberturas: nada de la sala los tapa.
        .setDepth(overCovers ? y + room.height : y - BEHIND_SHOOTER)
        .setVisible(true);
      const start = trailStart(this.#starts.get(bullet), { position: { x, y }, velocity });
      this.#starts.set(bullet, start);
      const color = this.#sprites.playerColor(shot?.playerId ?? 0);
      const trail = this.#imageAt(this.#trails, index, TRAIL_SPRITE);
      trail
        .setScale(trailLength(start, { x, y }, trail.width), sizeFactor)
        .setPosition(image.x, image.y)
        .setRotation(image.rotation)
        .setTint(color)
        .setDepth(image.depth - BEHIND_BULLET)
        .setVisible(true);
      const glow = this.#imageAt(this.#glows, index, GLOW_SPRITE);
      glow
        .setScale((image.displayWidth + GLOW_MARGIN) / glow.width)
        .setPosition(image.x, image.y)
        .setTint(color)
        .setDepth(trail.depth - BEHIND_BULLET)
        .setVisible(true);
    }
    for (const images of [this.#images, this.#trails, this.#glows]) {
      for (const image of images.slice(bullets.length)) image.setVisible(false);
    }
  }

  #imageAt(
    images: Phaser.GameObjects.Image[],
    index: number,
    sprite: string,
  ): Phaser.GameObjects.Image {
    const existing = images[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, sprite);
    this.#sprites.apply(image, sprite);
    images.push(image);
    return image;
  }
}
