import type Phaser from 'phaser';
import type { GameContent } from '../core/content/schemas';
import { contentOf } from '../core/simulation/enemies/enemy-kind';
import type { SimulationEvent } from '../core/simulation/events';
import type { SpriteLibrary } from '../game/sprites/sprite-library';
import {
  DamageNumbers,
  numberLook,
  placeOf,
  shownAmount,
  styleOf,
  type Blow,
  type DamageNumber,
} from './damage-numbers';
import { COLORS, DAMAGE_DEPTH } from './styles';
import { FONTS } from './text/bitmap-font';
import type { Texts } from './text/texts';

type DamageDealt = Extract<SimulationEvent, { type: 'damageDealt' }>;

/** De la cabeza al medio del número. */
const ABOVE_HEAD = 9;

interface Sign {
  label: Phaser.GameObjects.BitmapText;
  amount: number;
}

/** Los números de daño, encima de los enemigos. */
export class DamageSigns {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #texts: Texts;
  readonly #numbers = new DamageNumbers();
  readonly #signs = new Map<number, Sign>();
  #waiting: DamageDealt[] = [];

  constructor(scene: Phaser.Scene, { sprites, texts }: { sprites: SpriteLibrary; texts: Texts }) {
    this.#scene = scene;
    this.#sprites = sprites;
    this.#texts = texts;
  }

  add(event: DamageDealt): void {
    this.#waiting.push(event);
  }

  /** Una vez por cuadro, cuando ya llegaron todos. */
  update(tick: number, content: GameContent): void {
    const blows = this.#waiting.map((event) => blowOf(event, content));
    this.#numbers.add(blows, tick);
    this.#waiting = [];
    const shown = this.#numbers.shown(tick);
    this.#removeOthers(new Set(shown.map(({ id }) => id)));
    for (const number of shown) {
      const look = numberLook(number, tick);
      if (!look) continue;
      const label = this.#labelOf(number).setScale(look.scale).setAlpha(look.alpha);
      const { x, y } = placeOf(number, tick);
      label.setPosition(Math.round(x - label.width / 2), Math.round(y - label.height / 2));
    }
  }

  /** La sala cambió. */
  clear(): void {
    this.#waiting = [];
    this.#numbers.clear();
    this.#removeOthers(new Set());
  }

  #labelOf(number: DamageNumber): Phaser.GameObjects.BitmapText {
    const amount = shownAmount(number);
    const sign = this.#signs.get(number.id) ?? { label: this.#create(number), amount: 0 };
    this.#signs.set(number.id, sign);
    if (sign.amount !== amount) sign.label.setText(this.#texts.number(amount));
    sign.amount = amount;
    return sign.label;
  }

  #create(number: DamageNumber): Phaser.GameObjects.BitmapText {
    const { playerId, critical } = number;
    const font = styleOf(number) === 'normal' ? FONTS.small : FONTS.large;
    return this.#scene.add
      .bitmapText(0, 0, font, '')
      .setTint(playerId === null ? COLORS.nobody : this.#sprites.playerColor(playerId))
      .setDepth(critical ? DAMAGE_DEPTH + 1 : DAMAGE_DEPTH);
  }

  #removeOthers(shown: ReadonlySet<number>): void {
    for (const [id, { label }] of this.#signs) {
      if (shown.has(id)) continue;
      label.destroy();
      this.#signs.delete(id);
    }
  }
}

function blowOf(event: DamageDealt, content: GameContent): Blow {
  const { playerId, barrel, enemy, damage, critical, position, height } = event;
  const head = position.y - height - contentOf(event, content).body.height;
  return { playerId, barrel, enemy, damage, critical, at: { x: position.x, y: head - ABOVE_HEAD } };
}
