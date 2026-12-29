import type Phaser from 'phaser';
import type { SimulationEvent } from '../../core/simulation/events';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { playEffect } from '../effects/play-effect';

export const BLAST_SPRITE = 'efectos/blast';

type Explosion = Omit<Extract<SimulationEvent, { type: 'explosion' }>, 'type'>;

/** Del tamaño de lo que alcanza. */
export function showExplosion(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { position, height, radius, handHeight }: Explosion & { handHeight: number },
): void {
  playEffect(scene, sprites, {
    sprite: BLAST_SPRITE,
    position: { x: position.x, y: position.y - height - handHeight },
    scale: (2 * radius) / sprites.clip(BLAST_SPRITE).width,
    // Tapa a los que alcanza, también a los que están más abajo en la pantalla.
    depth: position.y + radius,
  });
}
