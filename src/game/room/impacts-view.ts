import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { SimulationEvent } from '../../core/simulation/events';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { playEffect } from './effect-view';

/** Lo que se ve donde pega un tiro, según su pieza. Las que no están no muestran nada. */
const IMPACTS: Partial<Record<string, string>> = { saw: 'efectos/saw_spark' };

export const IMPACT_SPRITES = Object.values(IMPACTS).filter((sprite) => sprite !== undefined);

type BulletHit = Extract<SimulationEvent, { type: 'bulletHit' }>;

export function showImpact(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { piece, position, height, size }: BulletHit,
  { players, room }: GameContent,
): void {
  const sprite = IMPACTS[piece];
  if (sprite === undefined) return;
  playEffect(scene, sprites, {
    sprite,
    position: { x: position.x, y: position.y - height - players.handHeight },
    scale: size,
    // Dura un instante: se ve siempre, aunque pegue detrás de algo.
    depth: position.y + room.height,
  });
}
