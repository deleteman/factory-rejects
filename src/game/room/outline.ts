import Phaser from 'phaser';

export const INK = 0x0e0b18;
export const SIDES = [
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
] as const;
// Detrás de las piezas que están a la misma altura: dos paredes pegadas llevan un solo contorno.
const BEHIND = 0.01;

/**
 * Le pone a una imagen un contorno oscuro de un píxel, sin tocar su PNG: son copias teñidas y
 * corridas hacia cada lado. Hay que llamarla cuando la imagen ya está en su lugar, y borrarlas con ella.
 */
export function addOutline(image: Phaser.GameObjects.Image): Phaser.GameObjects.Image[] {
  return SIDES.map(({ x, y }) =>
    image.scene.add
      .image(image.x + x, image.y + y, image.texture.key, image.frame.name)
      .setOrigin(image.originX, image.originY)
      .setDepth(image.depth - BEHIND)
      .setTint(INK)
      .setTintMode(Phaser.TintModes.FILL),
  );
}
