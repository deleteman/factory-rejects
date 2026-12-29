import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { EnemyBulletState } from '../../core/simulation/simulation-state';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import { ENEMY_BULLET_DEPTH } from '../../ui/styles';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { addShadow, placeShadow } from './ground-shadow';

/** Su color no lo usa nada más. */
export const ENEMY_BULLET_SPRITE = 'balas/enemy';
/** Chiquita: dice por dónde pasa en el piso, que es lo que hay que esquivar. */
const SHADOW_SCALE = 0.5;

interface Shown {
  image: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

/** Dibuja las balas enemigas, siempre por encima de la sala y de los efectos. */
export class EnemyBulletsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #shown: Shown[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    bullets: readonly EnemyBulletState[],
    { tick, content }: { tick: number; content: GameContent },
    drawPosition: (bullet: EnemyBulletState) => Vector,
  ): void {
    const { room, players } = content;
    const frame = this.#sprites.loopFrame(ENEMY_BULLET_SPRITE, tick / TICKS_PER_SECOND);
    for (const [index, bullet] of bullets.entries()) {
      const { x, y } = drawPosition(bullet);
      const at = { x: Math.round(x), y: Math.round(y) };
      const { image, shadow } = this.#shownAt(index);
      image
        .setFrame(frame)
        .setPosition(at.x, Math.round(y - bullet.height) - players.handHeight)
        .setVisible(true);
      placeShadow(shadow, bullet, { room, at });
      shadow.setVisible(true);
    }
    for (const { image, shadow } of this.#shown.slice(bullets.length)) {
      image.setVisible(false);
      shadow.setVisible(false);
    }
  }

  #shownAt(index: number): Shown {
    const existing = this.#shown[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, ENEMY_BULLET_SPRITE).setDepth(ENEMY_BULLET_DEPTH);
    this.#sprites.apply(image, ENEMY_BULLET_SPRITE);
    const created = { image, shadow: addShadow(this.#scene).setScale(SHADOW_SCALE) };
    this.#shown.push(created);
    return created;
  }
}
