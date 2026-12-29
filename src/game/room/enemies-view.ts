import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import { contentOf } from '../../core/simulation/enemies/enemy-kind';
import type { EnemyState } from '../../core/simulation/simulation-state';
import type { DrawPosition } from '../loop/simulation-runner';
import { directionName } from '../sprites/direction';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { coveredParts } from './covered-parts';
import { flash, isFlashing } from './flash';
import { addShadow, placeShadow } from './ground-shadow';
import { enemyStretch } from './enemy-stretch';
import { Silhouette } from './silhouette';
import { WalkCycle } from './walk-cycle';

/** Cada tipo se llama igual que su PNG. */
const spriteOf = (kind: string) => `enemigos/${kind}`;

/** Los de todos los tipos, para cargarlos antes de empezar. */
export function enemySprites({ enemies }: GameContent): string[] {
  return Object.keys(enemies.kinds).map(spriteOf);
}

const PIXELS_PER_RUN_FRAME = 9;
const APPEAR_TICKS = 12;
/** Distinta de la de los personajes: detrás de una plataforma hay que saber quién es quién. */
const HIDDEN_COLOR = 0xff7a6b;
/** El verde del ácido, mientras lo corroe. */
const CORRODED_COLOR = 0x86e04a;
const NO_TINT = 0xffffff;

interface View {
  tick: number;
  content: GameContent;
}

class EnemyView {
  readonly #image: Phaser.GameObjects.Image;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #hidden: Silhouette;
  readonly #walk = new WalkCycle(PIXELS_PER_RUN_FRAME);
  readonly #bornAt: number;
  readonly #sprite: string;

  constructor(
    scene: Phaser.Scene,
    sprites: SpriteLibrary,
    { kind, tick }: { kind: string; tick: number },
  ) {
    this.#sprite = spriteOf(kind);
    this.#shadow = addShadow(scene);
    this.#image = scene.add.image(0, 0, this.#sprite);
    sprites.apply(this.#image, this.#sprite);
    this.#hidden = new Silhouette(scene, HIDDEN_COLOR);
    this.#bornAt = tick;
  }

  update(enemy: EnemyState, position: DrawPosition, view: View & { sprites: SpriteLibrary }): void {
    const { tick, content, sprites } = view;
    const { x, y, height } = position;
    const at = { x: Math.round(x), y: Math.round(y) };
    const { room, players } = content;
    const enemyContent = contentOf(enemy, content);
    const inTheAir = enemy.motion.type === 'airborne' || enemy.motion.type === 'falling';
    const pose = this.#walk.pose(position, { tick, inTheAir });
    const stretch = enemyStretch(enemy.motion, enemyContent);
    const size = Math.min(1, (tick - this.#bornAt + 1) / APPEAR_TICKS);
    this.#image
      .setFrame(sprites.frame(this.#sprite, directionName(enemy.facing), pose))
      .setPosition(at.x, Math.round(at.y - height))
      .setDepth(y)
      .setScale(stretch.x * size, stretch.y * size);
    if (!isFlashing(this.#image)) this.#image.setTint(enemy.corrosion ? CORRODED_COLOR : NO_TINT);
    placeShadow(this.#shadow, { ...enemy, radius: enemyContent.bodyRadius }, { room, at });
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

/** Dibuja los enemigos vivos: suma los que llegan y saca los que ya no están. */
export class EnemiesView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #views = new Map<number, EnemyView>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    enemies: readonly EnemyState[],
    view: View,
    drawPosition: (enemy: EnemyState) => DrawPosition,
  ): void {
    const alive = new Set(enemies.map(({ id }) => id));
    for (const [id, gone] of this.#views) {
      if (alive.has(id)) continue;
      gone.destroy();
      this.#views.delete(id);
    }
    for (const enemy of enemies) {
      this.#viewOf(enemy, view.tick).update(enemy, drawPosition(enemy), {
        ...view,
        sprites: this.#sprites,
      });
    }
  }

  hit(id: number): void {
    this.#views.get(id)?.flash();
  }

  #viewOf({ id, kind }: EnemyState, tick: number): EnemyView {
    const existing = this.#views.get(id);
    if (existing) return existing;
    const created = new EnemyView(this.#scene, this.#sprites, { kind, tick });
    this.#views.set(id, created);
    return created;
  }
}
