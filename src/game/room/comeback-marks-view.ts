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
import { DropBeam } from './drop-beam';
import { SHADOW_DEPTH } from './room-depth';

// Casi el doble que el de un arma y sin anillos: no es algo que se agarre.
const BEAM_HEIGHT = 1.8;
/** Los segundos van adentro del haz, por encima de la cabeza de quien pase por ahí. */
const SECONDS_UP = 64;
const SECONDS_SCALE = 2;
/** Con la marca muy arriba, bajan lo justo para no salir de la pantalla. */
const SCREEN_MARGIN = 14;
// Nada de la sala los tapa, pero las balas enemigas se ven igual.
const SECONDS_DEPTH = DAMAGE_DEPTH - 1;

interface Mark {
  beam: DropBeam;
  seconds: Phaser.GameObjects.BitmapText;
  /** En qué paso empezó a levantarse. */
  since: number;
}

/** Un haz de su color donde va a volver cada caído, con los segundos que le faltan. */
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
    const highest = this.#scene.cameras.main.scrollY + SCREEN_MARGIN;
    // Si cayeron todos, ya no vuelve nadie.
    const someoneStands = standing(players).length > 0;
    for (const id of this.#marks.keys()) {
      if (players.every((player) => player.id !== id)) this.#remove(id);
    }
    for (const { id, comeback } of players) {
      if (!comeback || !someoneStands) {
        this.#remove(id);
        continue;
      }
      const { beam, seconds, since } = this.#markOf(id, tick);
      const x = Math.round(comeback.mark.x);
      const y = Math.round(comeback.mark.y - landingHeight(comeback.mark, content));
      const depth = comeback.mark.y;
      beam.update({ x, y, depth, floorDepth: y < depth ? depth : SHADOW_DEPTH, age: tick - since });
      seconds.setText(this.#texts.number(Math.ceil(comeback.left / TICKS_PER_SECOND)));
      seconds.setPosition(
        Math.round(x - seconds.width / 2),
        Math.round(Math.max(highest, y - SECONDS_UP) - seconds.height / 2),
      );
    }
  }

  #markOf(id: PlayerId, tick: number): Mark {
    const existing = this.#marks.get(id);
    if (existing) return existing;
    const color = this.#sprites.playerColor(id);
    const beam = new DropBeam(this.#scene, this.#sprites, { color, rings: 0, height: BEAM_HEIGHT });
    const seconds = this.#scene.add.bitmapText(0, 0, FONTS.large);
    seconds.setDepth(SECONDS_DEPTH).setScale(SECONDS_SCALE);
    const mark = { beam, seconds, since: tick };
    this.#marks.set(id, mark);
    return mark;
  }

  #remove(id: PlayerId): void {
    const mark = this.#marks.get(id);
    mark?.beam.destroy();
    mark?.seconds.destroy();
    this.#marks.delete(id);
  }
}
