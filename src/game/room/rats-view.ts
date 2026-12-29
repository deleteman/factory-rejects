import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { RatState } from '../../core/simulation/simulation-state';
import type { DrawPosition } from '../loop/simulation-runner';
import { directionName } from '../sprites/direction';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { coveredParts } from './covered-parts';
import { flash, isFlashing } from './flash';
import { addShadow, placeShadow } from './ground-shadow';
import { ratStretch } from './rat-stretch';
import { Silhouette } from './silhouette';
import { WalkCycle } from './walk-cycle';

export const RAT_SPRITE = 'enemigos/rat';

const PIXELS_PER_RUN_FRAME = 9;
const APPEAR_TICKS = 12;
/** Distinta de la de los personajes: detrás de una plataforma hay que saber quién es quién. */
const HIDDEN_COLOR = 0xff7a6b;
/** El verde del ácido, mientras la corroe. */
const CORRODED_COLOR = 0x86e04a;
const NO_TINT = 0xffffff;

interface View {
  tick: number;
  content: GameContent;
}

class RatView {
  readonly #image: Phaser.GameObjects.Image;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #hidden: Silhouette;
  readonly #walk = new WalkCycle(PIXELS_PER_RUN_FRAME);
  readonly #bornAt: number;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, tick: number) {
    this.#shadow = addShadow(scene);
    this.#image = scene.add.image(0, 0, RAT_SPRITE);
    sprites.apply(this.#image, RAT_SPRITE);
    this.#hidden = new Silhouette(scene, HIDDEN_COLOR);
    this.#bornAt = tick;
  }

  update(rat: RatState, position: DrawPosition, view: View & { sprites: SpriteLibrary }): void {
    const { tick, content, sprites } = view;
    const { x, y, height } = position;
    const at = { x: Math.round(x), y: Math.round(y) };
    const { room, players } = content;
    const ratContent = content.enemies.rat;
    const inTheAir = rat.motion.type === 'airborne' || rat.motion.type === 'falling';
    const pose = this.#walk.pose(position, { tick, inTheAir });
    const stretch = ratStretch(rat.motion, ratContent);
    const size = Math.min(1, (tick - this.#bornAt + 1) / APPEAR_TICKS);
    this.#image
      .setFrame(sprites.frame(RAT_SPRITE, directionName(rat.facing), pose))
      .setPosition(at.x, Math.round(at.y - height))
      .setDepth(y)
      .setScale(stretch.x * size, stretch.y * size);
    if (!isFlashing(this.#image)) this.#image.setTint(rat.corrosion ? CORRODED_COLOR : NO_TINT);
    placeShadow(this.#shadow, { ...rat, radius: ratContent.bodyRadius }, { room, at });
    const { x: left, y: top } = this.#image.getTopLeft();
    const { displayWidth: width, displayHeight } = this.#image;
    const body = { x: left, y: top, width, height: displayHeight, depth: y };
    this.#hidden.show(this.#image, coveredParts(body, room.platforms, players.bodyRadius));
  }

  flash(): void {
    flash(this.#image);
  }

  destroy(): void {
    this.#image.destroy();
    this.#shadow.destroy();
    this.#hidden.destroy();
  }
}

/** Dibuja las Rats vivas: suma las que llegan y saca las que ya no están. */
export class RatsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #views = new Map<number, RatView>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    rats: readonly RatState[],
    view: View,
    drawPosition: (rat: RatState) => DrawPosition,
  ): void {
    const alive = new Set(rats.map(({ id }) => id));
    for (const [id, gone] of this.#views) {
      if (alive.has(id)) continue;
      gone.destroy();
      this.#views.delete(id);
    }
    for (const rat of rats) {
      this.#viewOf(rat.id, view.tick).update(rat, drawPosition(rat), {
        ...view,
        sprites: this.#sprites,
      });
    }
  }

  hit(id: number): void {
    this.#views.get(id)?.flash();
  }

  #viewOf(id: number, tick: number): RatView {
    const existing = this.#views.get(id);
    if (existing) return existing;
    const created = new RatView(this.#scene, this.#sprites, tick);
    this.#views.set(id, created);
    return created;
  }
}
