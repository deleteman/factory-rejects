import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import { SIGN_DEPTH } from '../../ui/styles';
import type { Shake } from '../camera/shake';
import { BLAST_SPRITE, showExplosion } from '../room/explosions-view';
import { IMPACT_SPRITES, ImpactsView } from '../room/impacts-view';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { MuzzleBlasts } from './muzzle-blasts';
import { pickEffects, type EffectEvent } from './pick-effects';
import { playEffect } from './play-effect';
import {
  showEntryOrExit,
  showLanding,
  showWeaponBlast,
  WEAPON_BLAST_SPRITES,
  weaponBlastForce,
} from './weapon-blast';

const BITE_SPRITE = 'efectos/mordisco';
export const EFFECT_SPRITES: readonly string[] = [
  ...new Set([...IMPACT_SPRITES, BLAST_SPRITE, ...WEAPON_BLAST_SPRITES, BITE_SPRITE]),
];

/** A cuántos píxeles de los pies muerde. */
const MOUTH_HEIGHT = 20;
const BITE_FORCE = 0.5;
/** Caer del cielo: menos que tirar un arma llena. */
const LANDING_FORCE = 0.6;
// Las de los Blast apenas se sienten: pueden ser varias por segundo.
const EXPLOSION_FORCE = { perPixel: 1 / 110, most: 0.55 };

type PositionOf = (id: PlayerId) => (Vector & { height: number }) | undefined;

/** Lo que se ve de cada golpe. Junta los de un cuadro, y muestra hasta el tope. */
export class Effects {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #shake: Shake;
  readonly #impacts: ImpactsView;
  readonly #muzzles = new MuzzleBlasts();
  #waiting: EffectEvent[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, shake: Shake) {
    this.#scene = scene;
    this.#sprites = sprites;
    this.#shake = shake;
    this.#impacts = new ImpactsView(scene, sprites);
  }

  add(event: EffectEvent): void {
    this.#waiting.push(event);
  }

  /** Una vez por cuadro, cuando ya llegaron todos. */
  show(content: GameContent, positionOf: PositionOf): void {
    const now = this.#scene.time.now;
    const picked = pickEffects(this.#waiting.filter((event) => this.#muzzles.lets(event, now)));
    this.#waiting = [];
    for (const event of picked) {
      if (event.type === 'pieceEaten') {
        this.#bite(() => {
          const at = positionOf(event.playerId);
          return at && { x: at.x, y: at.y - at.height - MOUTH_HEIGHT };
        });
      } else this.#showInRoom(event, content, positionOf);
    }
  }

  /** La sala cambió: el piso está limpio. */
  clear(): void {
    this.#impacts.clear();
  }

  #showInRoom(
    event: Exclude<EffectEvent, { type: 'pieceEaten' }>,
    content: GameContent,
    positionOf: PositionOf,
  ): void {
    const { handHeight } = content.players;
    if (event.type === 'bulletHit') this.#impacts.show(event, content);
    else if (event.type === 'explosion') {
      const { muzzleOf } = event;
      const owner = muzzleOf === undefined ? undefined : () => positionOf(muzzleOf);
      showExplosion(this.#scene, this.#sprites, { ...event, handHeight, owner });
      // Con cada disparo, la pantalla no pararía de temblar.
      if (owner) return;
      const { perPixel, most } = EXPLOSION_FORCE;
      this.#shake.hit(Math.min(most, event.radius * perPixel));
    } else if (event.type === 'playerArrived' || event.type === 'playerLeft') {
      showEntryOrExit(this.#scene, this.#sprites, event);
    } else if (event.type === 'playerReturned') {
      showLanding(this.#scene, this.#sprites, event);
      this.#shake.hit(LANDING_FORCE);
    } else {
      const most = content.throwing.executions;
      showWeaponBlast(this.#scene, this.#sprites, { event, most, handHeight });
      this.#shake.hit(weaponBlastForce(event.executions, most));
    }
  }

  #bite(mouth: () => Vector | undefined): void {
    const position = mouth();
    if (!position) return;
    playEffect(this.#scene, this.#sprites, {
      sprite: BITE_SPRITE,
      position,
      follow: mouth,
      ...{ scale: 1, depth: SIGN_DEPTH },
    });
    this.#shake.hit(BITE_FORCE);
  }
}
