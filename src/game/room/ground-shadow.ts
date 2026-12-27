import type Phaser from 'phaser';
import { supportHeight } from '../../core/collision/room-solids';
import type { Room } from '../../core/content/room-schema';
import type { Vector } from '../../core/math/vector';

export const SHADOW_SPRITE = 'efectos/sombra';

// Encima del piso y debajo de los personajes, que se ordenan por su altura en la pantalla.
const SHADOW_DEPTH = -0.5;
// Arriba de algo tiene que verse sobre eso, pero siempre detrás de su personaje.
const SHADOW_BEHIND = 0.001;

export function addShadow(scene: Phaser.Scene): Phaser.GameObjects.Image {
  return scene.add.image(0, 0, SHADOW_SPRITE).setDepth(SHADOW_DEPTH);
}

/** Marca siempre dónde va a caer: en el piso, o encima de una plataforma o una caja. */
export function placeShadow(
  shadow: Phaser.GameObjects.Image,
  { position, height, radius }: { position: Vector; height: number; radius: number },
  { room, at }: { room: Room; at: Vector },
): void {
  const support = supportHeight(room, position, { radius, height });
  shadow
    .setPosition(at.x, at.y - Math.round(support))
    .setDepth(support > 0 ? position.y - SHADOW_BEHIND : SHADOW_DEPTH);
}
