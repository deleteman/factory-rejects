import type Phaser from 'phaser';
import { FONTS } from './text/bitmap-font';
import type { Texts } from './text/texts';

const BOTTOM_MARGIN = 40;
// Encima de todo lo que hay en la sala.
const DEPTH = 100_000;

/** El cartel que invita a sumarse mientras no hay nadie. */
export class JoinPrompt {
  readonly #label: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene, texts: Texts) {
    const { width, height } = scene.cameras.main;
    const label = scene.add.bitmapText(0, 0, FONTS.large, texts.text('join.prompt'));
    // Se centra a mano, en píxeles enteros: con el origen al medio, las letras quedarían borrosas.
    label.setPosition(Math.round((width - label.width) / 2), height - BOTTOM_MARGIN);
    this.#label = label.setScrollFactor(0).setDepth(DEPTH);
  }

  update(playerCount: number): void {
    this.#label.setVisible(playerCount === 0);
  }
}
