import type Phaser from 'phaser';
import type { SpriteLibrary } from '../sprites/sprite-library';

export const FLOOR_SPRITE = 'escenario/floor_tile_small';
// Los personajes se ordenan por su altura en la pantalla, que nunca es negativa.
const FLOOR_DEPTH = -1;

/** Cubre la sala con baldosas. */
export function addFloor(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  room: { width: number; height: number },
): void {
  const tile = scene.textures.getFrame(FLOOR_SPRITE);
  for (let y = 0; y < room.height; y += tile.height) {
    for (let x = 0; x < room.width; x += tile.width) {
      const image = scene.add.image(x, y, FLOOR_SPRITE);
      sprites.apply(image, FLOOR_SPRITE);
      image.setOrigin(0).setDepth(FLOOR_DEPTH);
    }
  }
}
