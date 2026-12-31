import type Phaser from 'phaser';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { Bar } from '../components/bar';
import { HUD_DEPTH } from '../styles';
import { FONTS } from '../text/bitmap-font';
import type { Texts } from '../text/texts';
import type { Rect } from './corners';

const GAP = 3;
const LABEL_HEIGHT = 10;
const HEIGHT = LABEL_HEIGHT + 8;

/** Mientras alguien mantiene el botón de irse, se llena al lado de su panel, del lado del medio de la pantalla. */
export class LeaveBar {
  readonly #root: Phaser.GameObjects.Container;
  readonly #bar: Bar;

  constructor(
    scene: Phaser.Scene,
    { sprites, texts }: { sprites: SpriteLibrary; texts: Texts },
    { panel, color }: { panel: Rect; color: number },
  ) {
    const below = panel.y < scene.cameras.main.height / 2;
    const y = below ? panel.y + panel.height + GAP : panel.y - GAP - HEIGHT;
    this.#root = scene.add.container(panel.x, y).setScrollFactor(0).setDepth(HUD_DEPTH);
    this.#root.add(scene.add.bitmapText(0, 0, FONTS.small, texts.text('leave.hold')));
    const place = { x: 0, y: LABEL_HEIGHT, width: panel.width };
    this.#bar = new Bar(this.#root, sprites, { ...place, color });
    this.#root.setVisible(false);
  }

  /** `part` va de 0 a 1. Sin nada, no se ve. */
  update(part: number): void {
    this.#root.setVisible(part > 0);
    this.#bar.update(part);
  }
}
