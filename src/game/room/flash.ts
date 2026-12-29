import Phaser from 'phaser';
import { comfort } from '../effects/comfort';

const FLASH_COLOR = 0xffffff;
const FLASH_MS = 60;

/** Si todavía se la ve blanca por un golpe. */
export function isFlashing(image: Phaser.GameObjects.Image): boolean {
  return image.tintMode === Phaser.TintModes.FILL;
}

/** Un golpe: la imagen se pone blanca un instante, y vuelve a su tinte. */
export function flash(image: Phaser.GameObjects.Image, tint = 0xffffff): void {
  if (comfort.flash === 0) return;
  image.setTint(FLASH_COLOR).setTintMode(Phaser.TintModes.FILL);
  image.scene.time.delayedCall(FLASH_MS, () => {
    // En el medio la pueden haber borrado.
    if (image.active) image.setTint(tint).setTintMode(Phaser.TintModes.MULTIPLY);
  });
}
