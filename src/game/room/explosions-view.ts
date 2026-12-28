import type Phaser from 'phaser';
import type { SimulationEvent } from '../../core/simulation/events';
import type { SpriteLibrary } from '../sprites/sprite-library';

export const BLAST_SPRITE = 'efectos/blast';

type Explosion = Extract<SimulationEvent, { type: 'explosion' }>;

/** Pasa la tira de cuadros una vez, del tamaño de lo que alcanza, y desaparece. */
export function showExplosion(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { position, height, radius, handHeight }: Explosion & { handHeight: number },
): void {
  const { frames, perSecond, width } = sprites.clip(BLAST_SPRITE);
  const image = scene.add
    .image(Math.round(position.x), Math.round(position.y - height - handHeight), BLAST_SPRITE)
    .setScale((2 * radius) / width)
    // Tapa a los que alcanza, también a los que están más abajo en la pantalla.
    .setDepth(position.y + radius);
  sprites.apply(image, BLAST_SPRITE);
  scene.tweens.addCounter({
    from: 0,
    to: frames,
    duration: (frames / perSecond) * 1000,
    onUpdate: (tween) => {
      const frame = Math.min(frames - 1, Math.floor(tween.getValue() ?? 0));
      sprites.apply(image, BLAST_SPRITE, frame);
    },
    onComplete: () => {
      image.destroy();
    },
  });
}
