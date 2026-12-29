import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { HealthDropState } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';
import { COLORS } from '../../ui/styles';
import type { DrawPosition } from '../loop/simulation-runner';
import type { SpriteLibrary } from '../sprites/sprite-library';
import type { Cover } from './covered-parts';
import { DropBeam } from './drop-beam';
import { addShadow, placeShadow } from './ground-shadow';
import { isShown, lingerInFront } from './health-drop-look';
import { hover } from './hover';
import { Silhouette } from './silhouette';

export const HEALTH_SPRITE = 'drops/vida';
/** Menos que un arma: el alto del haz dice cuánto importa. */
const BEAM_HEIGHT = 0.7;
const BEAM_BEHIND = 0.0008;
/** Del piso al medio de la cruz. */
const CENTER_HEIGHT = 9;

interface View {
  tick: number;
  content: GameContent;
  covers: readonly Cover[];
}

class HealthDropView {
  readonly #sprites: SpriteLibrary;
  readonly #cross: Phaser.GameObjects.Image;
  readonly #beam: DropBeam;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #hidden: Silhouette;
  #restingSince: number | null = null;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#sprites = sprites;
    this.#beam = new DropBeam(scene, sprites, {
      ...{ color: COLORS.health, rings: 0, height: BEAM_HEIGHT },
    });
    this.#shadow = addShadow(scene);
    this.#cross = scene.add.image(0, 0, HEALTH_SPRITE);
    sprites.apply(this.#cross, HEALTH_SPRITE);
    this.#hidden = new Silhouette(scene, COLORS.health);
  }

  update(drop: HealthDropState, position: DrawPosition, { tick, content, covers }: View): void {
    if (drop.landed && drop.rise === 0) this.#restingSince ??= tick;
    else this.#restingSince = null;
    const { lift, facing } = hover(tick - (this.#restingSince ?? tick), 0);
    const at = { x: Math.round(position.x), y: Math.round(position.y) };
    const { bodyRadius, duration } = content.healthDrops;
    placeShadow(this.#shadow, { ...drop, radius: bodyRadius }, { room: content.room, at });
    this.#beam.update({
      ...{ x: at.x, y: this.#shadow.y, age: drop.ticks },
      ...{ depth: position.y - BEAM_BEHIND, floorDepth: this.#shadow.depth },
    });
    this.#cross
      .setPosition(at.x, Math.round(at.y - position.height - lift) - CENTER_HEIGHT)
      .setDepth(position.y)
      .setFrame(this.#sprites.weaponFrame(HEALTH_SPRITE, lingerInFront(facing)))
      .setVisible(isShown(drop.ticks, secondsToTicks(duration)));
    if (this.#cross.visible) this.#hidden.update(this.#cross, position.y, covers);
    else this.#hidden.hide();
  }

  destroy(): void {
    this.#beam.destroy();
    this.#shadow.destroy();
    this.#cross.destroy();
    this.#hidden.destroy();
  }
}

/** La vida que espera en el piso: una cruz que gira, con su haz verde. */
export class HealthDropsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #views = new Map<number, HealthDropView>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    drops: readonly HealthDropState[],
    view: View,
    draw: (drop: HealthDropState) => DrawPosition,
  ): void {
    const lying = new Set(drops.map(({ id }) => id));
    for (const [id, gone] of this.#views) {
      if (lying.has(id)) continue;
      gone.destroy();
      this.#views.delete(id);
    }
    for (const drop of drops) {
      const shown = this.#views.get(drop.id) ?? new HealthDropView(this.#scene, this.#sprites);
      this.#views.set(drop.id, shown);
      shown.update(drop, draw(drop), view);
    }
  }
}
