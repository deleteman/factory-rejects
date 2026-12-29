import type Phaser from 'phaser';
import type { SpriteLibrary } from '../sprites/sprite-library';

const COLLAPSE_MS = 120;
const BLINK_MS = 33;
// Encima del piso y de su sombra, y debajo de quien camina: los restos no estorban.
const REMAINS_DEPTH = -0.5;

export interface PieceImages {
  body: Phaser.GameObjects.Image;
  outline: Phaser.GameObjects.Image[];
  shadow: Phaser.GameObjects.Image | undefined;
  /** Mientras titila. */
  blink?: Phaser.Time.TimerEvent;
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

function showFrame({ body, outline }: PieceImages, sprites: SpriteLibrary, frame: string): void {
  const index = sprites.namedFrame(body.texture.key, frame);
  for (const image of [body, ...outline]) image.setFrame(index, false, false);
}

/** Alterna entre entero y avisando, hasta que alguien frene `blink`. */
export function blinkCover(cover: PieceImages, sprites: SpriteLibrary): void {
  let warning = true;
  showFrame(cover, sprites, 'avisa');
  cover.blink = cover.body.scene.time.addEvent({
    delay: BLINK_MS,
    loop: true,
    callback: () => {
      warning = !warning;
      showFrame(cover, sprites, warning ? 'avisa' : 'entero');
    },
  });
}

/** Lo que queda en el piso de un barril que explotó. */
export function leaveRemains(cover: PieceImages, sprites: SpriteLibrary): void {
  cover.blink?.remove();
  cover.shadow?.setVisible(false);
  showFrame(cover, sprites, 'roto');
  for (const image of cover.outline) image.setDepth(REMAINS_DEPTH - 0.01);
  cover.body.setDepth(REMAINS_DEPTH);
}
