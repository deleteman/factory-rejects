import Phaser from 'phaser';

const FLASH_COLOR = 0xffffff;
const FLASH_MS = 60;

/** Un golpe: la imagen se pone blanca un instante. */
export function flash(image: Phaser.GameObjects.Image): void {
  image.setTint(FLASH_COLOR).setTintMode(Phaser.TintModes.FILL);
  image.scene.time.delayedCall(FLASH_MS, () => {
    // En el medio la pueden haber borrado.
    if (image.active) image.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  });
}
