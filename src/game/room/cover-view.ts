import Phaser from 'phaser';

const FLASH_COLOR = 0xffffff;
const FLASH_MS = 60;
const COLLAPSE_MS = 120;

export interface PieceImages {
  body: Phaser.GameObjects.Image;
  outline: Phaser.GameObjects.Image[];
  shadow: Phaser.GameObjects.Image | undefined;
}

/** Un tiro le pegó: se pone blanca un instante. */
export function flashCover({ body }: PieceImages): void {
  body.setTint(FLASH_COLOR).setTintMode(Phaser.TintModes.FILL);
  body.scene.time.delayedCall(FLASH_MS, () => {
    // Si en el medio cambió la sala, ya no existe.
    if (body.active) body.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  });
}

/** Se aplasta contra el piso y desaparece. Se borra recién cuando se cambia la sala. */
export function collapseCover({ body, outline, shadow }: PieceImages): void {
  shadow?.setVisible(false);
  const images = [body, ...outline];
  body.scene.tweens.add({
    targets: images,
    scaleY: 0,
    scaleX: 1.2,
    duration: COLLAPSE_MS,
    onComplete: () => {
      for (const image of images) if (image.active) image.setVisible(false);
    },
  });
}
