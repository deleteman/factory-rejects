import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { PlayerId } from '../../core/simulation/commands';
import { landingHeight } from '../../core/simulation/comeback';
import { standing } from '../../core/simulation/health';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import { DAMAGE_DEPTH } from '../../ui/styles';
import { FONTS } from '../../ui/text/bitmap-font';
import type { Texts } from '../../ui/text/texts';
import type { SpriteLibrary } from '../sprites/sprite-library';

export const MARK_SPRITE = 'hud/marca';
// Nada de la sala la tapa, pero las balas enemigas se ven igual.
const DEPTH = DAMAGE_DEPTH - 2;

interface Mark {
  ring: Phaser.GameObjects.Image;
  seconds: Phaser.GameObjects.BitmapText;
}

/** Dónde va a volver cada caído, con su color y los segundos que le faltan. */
export class ComebackMarksView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #texts: Texts;
  readonly #marks = new Map<PlayerId, Mark>();

  constructor(scene: Phaser.Scene, { sprites, texts }: { sprites: SpriteLibrary; texts: Texts }) {
    this.#scene = scene;
    this.#sprites = sprites;
    this.#texts = texts;
  }

  update(players: readonly PlayerState[], tick: number, content: GameContent): void {
    // Si cayeron todos, ya no vuelve nadie.
    const someoneStands = standing(players).length > 0;
    for (const { id, comeback } of players) {
      const { ring, seconds } = this.#markOf(id);
      const visible = someoneStands && comeback !== null;
      ring.setVisible(visible);
      seconds.setVisible(visible);
      if (!comeback) continue;
      const x = Math.round(comeback.mark.x);
      const y = Math.round(comeback.mark.y - landingHeight(comeback.mark, content));
      const frame = this.#sprites.loopFrame(MARK_SPRITE, tick / TICKS_PER_SECOND);
      ring.setPosition(x, y).setFrame(frame);
      seconds.setText(this.#texts.number(Math.ceil(comeback.left / TICKS_PER_SECOND)));
      seconds.setPosition(Math.round(x - seconds.width / 2), Math.round(y - seconds.height / 2));
    }
  }

  #markOf(id: PlayerId): Mark {
    const existing = this.#marks.get(id);
    if (existing) return existing;
    const ring = this.#scene.add.image(0, 0, MARK_SPRITE);
    this.#sprites.apply(ring, MARK_SPRITE);
    ring.setTint(this.#sprites.playerColor(id)).setDepth(DEPTH);
    const seconds = this.#scene.add.bitmapText(0, 0, FONTS.large).setDepth(DEPTH + 1);
    const mark = { ring, seconds };
    this.#marks.set(id, mark);
    return mark;
  }
}
