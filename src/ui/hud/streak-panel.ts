import type Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { Bar } from '../components/bar';
import { COLORS, DIMMED_ALPHA, HUD_DEPTH, STREAK_COLORS } from '../styles';
import { FONTS } from '../text/bitmap-font';
import type { Texts } from '../text/texts';
import { hidesSomeone, type Rect } from './corners';
import { PANEL_SPRITE } from './player-panel';
import type { StreakLook } from './streak-look';

const DROP_SPRITE = 'streak/botin';
export const STREAK_PANEL_SPRITES: readonly string[] = [DROP_SPRITE];

export const STREAK_PANEL_SIZE = { width: 58, height: 65 };
const CENTER = STREAK_PANEL_SIZE.width / 2;
const PADDING = 6;
/** El medio de las cifras, que no es el del renglón: abajo le queda lugar para las comas. */
const COUNT_Y = 19;
const COUNT_SCALE = 2;
const DROP_Y = 41;
const BAR_Y = 52;
const FADE_MS = 80;
/** Al llegar una calavera, el número salta y se pone blanco un momento. */
const LANDED = { ticks: 7, lift: 3 };
const WHITE = 0xffffff;

/** La Streak de un jugador, al lado de su panel: las bajas, el arma que sueltan y el tiempo que queda. */
export class StreakPanel {
  readonly #sprites: SpriteLibrary;
  readonly #texts: Texts;
  readonly #rect: Rect;
  readonly #root: Phaser.GameObjects.Container;
  readonly #count: Phaser.GameObjects.BitmapText;
  readonly #drop: Phaser.GameObjects.Image;
  readonly #bar: Bar;
  #last = { count: 0, landedAt: -Infinity };

  constructor(
    scene: Phaser.Scene,
    { sprites, texts }: { sprites: SpriteLibrary; texts: Texts },
    { rect, color }: { rect: Rect; color: number },
  ) {
    this.#sprites = sprites;
    this.#texts = texts;
    this.#rect = rect;
    const root = scene.add.container(rect.x, rect.y).setScrollFactor(0).setDepth(HUD_DEPTH);
    this.#root = root.setAlpha(0);
    sprites.addFrameTo(root, PANEL_SPRITE, { x: 0, y: 0, ...STREAK_PANEL_SIZE }).setTint(color);
    this.#count = scene.add.bitmapText(0, 0, FONTS.large).setScale(COUNT_SCALE);
    root.add(this.#count);
    this.#drop = sprites.addTo(root, DROP_SPRITE).setPosition(CENTER, DROP_Y);
    const width = STREAK_PANEL_SIZE.width - 2 * PADDING;
    this.#bar = new Bar(root, sprites, { x: PADDING, y: BAR_Y, width, color: COLORS.shots });
  }

  /** El medio del número, en la pantalla: ahí llegan las calaveras. */
  get target(): Vector {
    return { x: this.#rect.x + CENTER, y: this.#rect.y + COUNT_Y };
  }

  /** El que se fue no tiene panel. */
  show(visible: boolean): void {
    this.#root.setVisible(visible);
  }

  /** `feet` es dónde pisan los que no se tienen que tapar. */
  update(
    look: StreakLook | null,
    { tick, down }: { tick: number; down: boolean },
    { feet, elapsedMs }: { feet: readonly Vector[]; elapsedMs: number },
  ): void {
    const covering = down || hidesSomeone(this.#rect, feet);
    const target = look === null ? 0 : covering ? DIMMED_ALPHA : 1;
    const remaining = Math.exp(-elapsedMs / FADE_MS);
    this.#root.setAlpha(target + (this.#root.alpha - target) * remaining);
    this.#showCount(look?.count ?? 0, tick);
    // Al irse, se apaga con lo último que mostraba.
    if (look === null) return;
    const color = STREAK_COLORS[look.color];
    const landed = tick - this.#last.landedAt < LANDED.ticks;
    this.#count.setTint(landed ? WHITE : color);
    this.#drop.setFrame(this.#sprites.namedFrame(DROP_SPRITE, look.level));
    this.#bar.tint(color).update(look.time);
  }

  #showCount(count: number, tick: number): void {
    if (count > this.#last.count) this.#last.landedAt = tick;
    this.#last.count = count;
    const label = this.#count.setText(this.#texts.number(count));
    const lift = tick - this.#last.landedAt < LANDED.ticks ? LANDED.lift : 0;
    label.setPosition(
      Math.round(CENTER - label.width / 2),
      Math.round(COUNT_Y - label.height / 2) - lift,
    );
  }
}
