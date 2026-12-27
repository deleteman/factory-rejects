import type Phaser from 'phaser';

const COLLAPSE_MS = 120;

export interface PieceImages {
  body: Phaser.GameObjects.Image;
  outline: Phaser.GameObjects.Image[];
  shadow: Phaser.GameObjects.Image | undefined;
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
