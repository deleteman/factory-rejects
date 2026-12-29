import Phaser from 'phaser';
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
  tint?: number;
  alpha?: number;
  /** Se suma a lo que hay debajo, como la luz. */
  glow?: boolean;
  /** Si va pegado a algo que se mueve, dónde está ahora. */
  follow?: () => Vector | null | undefined;
  /** Si su profundidad cambia mientras se ve, cuál es ahora. */
  depthNow?: (() => number | undefined) | undefined;
}

/** Pasa la tira de cuadros una vez y desaparece. */
export function playEffect(scene: Phaser.Scene, sprites: SpriteLibrary, effect: Effect): void {
  const { sprite, position, scale, depth } = effect;
  const { variant = 0, tint = 0xffffff, alpha = 1, glow = false } = effect;
  const { frames, perSecond } = sprites.clip(sprite);
  const first = variant * frames;
  const image = scene.add
    .image(Math.round(position.x), Math.round(position.y), sprite)
    .setScale(scale)
    .setDepth(depth)
    .setTint(tint)
    .setAlpha(alpha)
    .setBlendMode(glow ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
  sprites.apply(image, sprite, first);
  scene.tweens.addCounter({
    from: 0,
    to: frames,
    duration: (frames / perSecond) * 1000,
    onUpdate: (tween) => {
      const frame = Math.min(frames - 1, Math.floor(tween.getValue() ?? 0));
      sprites.apply(image, sprite, first + frame);
      const at = effect.follow?.();
      if (at) image.setPosition(Math.round(at.x), Math.round(at.y));
      image.setDepth(effect.depthNow?.() ?? depth);
    },
    onComplete: () => {
      image.destroy();
    },
  });
}
