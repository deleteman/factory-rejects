import type Phaser from 'phaser';
import { FIXED_SLOTS, WEAPON_SLOTS, type GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import { isDown } from '../../core/simulation/health';
import type { PlayerState } from '../../core/simulation/simulation-state';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { Bar } from '../components/bar';
import { Slot, SLOT_SIZE } from '../components/slot';
import { SmallWeapon } from '../components/small-weapon';
import { CHASSIS_ICONS } from '../icons';
import { COLORS, DIMMED_ALPHA, HUD_DEPTH } from '../styles';
import { FONTS } from '../text/bitmap-font';
import type { Texts } from '../text/texts';
import { hidesSomeone, type Rect } from './corners';
import { panelLook, type Eaten } from './panel-look';

export const PANEL_SPRITE = 'marcos/panel';

// A la izquierda, lo que es del monstruo: vida y slots fijos. A la derecha, lo del arma.
const PADDING = 6;
const HALF = FIXED_SLOTS * SLOT_SIZE;
const GAP = 6;
const RIGHT = PADDING + HALF + GAP;
const BARS_Y = 9;
const SLOTS_Y = 34;
const OTHERS_Y = 55;
const ICON_CENTER = 9;
const SHOTS_BAR = { x: RIGHT + 21, width: 29 };
const SHOTS_TEXT_X = RIGHT + 53;
export const PANEL_SIZE = { width: 2 * PADDING + 2 * HALF + GAP, height: 65 };

// Cuánto tarda en volverse transparente, o en volver.
const FADE_MS = 80;

/** El panel de un jugador, en su esquina y con su color. No se abre ni se cierra nunca. */
export class PlayerPanel {
  readonly #sprites: SpriteLibrary;
  readonly #texts: Texts;
  readonly #rect: Rect;
  readonly #root: Phaser.GameObjects.Container;
  readonly #health: Bar;
  readonly #fixed: readonly Slot[];
  readonly #weapon: readonly Slot[];
  readonly #chassis: Phaser.GameObjects.Image;
  readonly #shotsBar: Bar;
  readonly #shotsText: Phaser.GameObjects.BitmapText;
  readonly #others: readonly SmallWeapon[];
  #eaten: Eaten | null = null;

  constructor(
    scene: Phaser.Scene,
    { sprites, texts }: { sprites: SpriteLibrary; texts: Texts },
    { rect, color }: { rect: Rect; color: number },
  ) {
    this.#sprites = sprites;
    this.#texts = texts;
    this.#rect = rect;
    const root = scene.add.container(rect.x, rect.y).setScrollFactor(0).setDepth(HUD_DEPTH);
    this.#root = root;
    sprites.addFrameTo(root, PANEL_SPRITE, { x: 0, y: 0, ...PANEL_SIZE }).setTint(color);
    const bar = { y: BARS_Y - 4 };
    const slotsFrom = (left: number, count: number) =>
      Array.from({ length: count }, (_, index) => {
        const x = left + SLOT_SIZE * (index + 0.5);
        return new Slot(root, sprites, { x, y: SLOTS_Y, color });
      });
    this.#health = new Bar(root, sprites, {
      ...{ ...bar, x: PADDING, width: HALF, color: COLORS.health },
    });
    this.#fixed = slotsFrom(PADDING, FIXED_SLOTS);
    this.#weapon = slotsFrom(RIGHT, WEAPON_SLOTS);
    this.#chassis = sprites.addTo(root, CHASSIS_ICONS).setPosition(RIGHT + ICON_CENTER, BARS_Y);
    this.#shotsBar = new Bar(root, sprites, { ...bar, ...SHOTS_BAR, color: COLORS.shots });
    this.#shotsText = scene.add.bitmapText(SHOTS_TEXT_X, BARS_Y - 4, FONTS.small);
    root.add(this.#shotsText);
    this.#others = [PADDING, RIGHT].map(
      (left) => new SmallWeapon(root, sprites, { x: left + ICON_CENTER, y: OTHERS_Y }),
    );
  }

  /** El que se fue no tiene panel. */
  show(visible: boolean): void {
    this.#root.setVisible(visible);
  }

  /** La pieza nueva se destaca un momento, para ver dónde quedó. */
  eat(slot: number, tick: number): void {
    this.#eaten = { slot, tick };
  }

  /** `feet` es dónde pisan los que no se tienen que tapar, en la pantalla. */
  update(
    player: PlayerState,
    { content, tick }: { content: GameContent; tick: number },
    { feet, elapsedMs }: { feet: readonly Vector[]; elapsedMs: number },
  ): void {
    const { health, fixed, weapon, others } = panelLook(player, content, {
      tick,
      eaten: this.#eaten,
    });
    this.#health.update(health);
    this.#fixed.forEach((slot, index) => {
      slot.update(fixed[index]);
    });
    this.#weapon.forEach((slot, index) => {
      slot.update(weapon?.slots[index]);
    });
    this.#chassis.setVisible(weapon !== null);
    this.#shotsText.setVisible(weapon !== null);
    this.#shotsBar.setVisible(weapon !== null);
    if (weapon) {
      this.#chassis.setFrame(this.#sprites.namedFrame(CHASSIS_ICONS, weapon.chassis));
      this.#shotsBar.update(weapon.load);
      this.#shotsText.setText(this.#texts.number(weapon.shots));
    }
    this.#others.forEach((small, index) => {
      const other = others[index];
      if (other) small.update(other.chassis, other.pieces);
    });
    const target = isDown(player) || hidesSomeone(this.#rect, feet) ? DIMMED_ALPHA : 1;
    const remaining = Math.exp(-elapsedMs / FADE_MS);
    this.#root.setAlpha(target + (this.#root.alpha - target) * remaining);
  }
}
