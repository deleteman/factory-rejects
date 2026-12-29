import type Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import type { SpriteLibrary } from '../sprites/sprite-library';

interface Effect {
  sprite: string;
  /** En la pantalla. */
  position: Vector;
  scale: number;
  depth: number;
  /** Cuál de sus filas de cuadros, si tiene varias. */
  variant?: number;
}

/** Pasa la tira de cuadros una vez y desaparece. */
export function playEffect(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { sprite, position, scale, depth, variant = 0 }: Effect,
): void {
  const { frames, perSecond } = sprites.clip(sprite);
  const first = variant * frames;
  const image = scene.add
    .image(Math.round(position.x), Math.round(position.y), sprite)
    .setScale(scale)
    .setDepth(depth);
  sprites.apply(image, sprite, first);
  scene.tweens.addCounter({
    from: 0,
    to: frames,
    duration: (frames / perSecond) * 1000,
    onUpdate: (tween) => {
      const frame = Math.min(frames - 1, Math.floor(tween.getValue() ?? 0));
      sprites.apply(image, sprite, first + frame);
    },
    onComplete: () => {
      image.destroy();
    },
  });
}
