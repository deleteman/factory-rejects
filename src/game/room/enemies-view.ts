import type Phaser from 'phaser';
import type { EnemyContent, GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import { contentOf } from '../../core/simulation/enemies/enemy-kind';
import type { EnemyState } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';
import { ENEMY_BULLET_DEPTH } from '../../ui/styles';
import type { DrawPosition } from '../loop/simulation-runner';
import { directionName } from '../sprites/direction';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { coveredParts, type Cover } from './covered-parts';
import { ENEMY_BULLET_SPRITE } from './enemy-bullets-view';
import { flash, isFlashing } from './flash';
import { addShadow, placeShadow } from './ground-shadow';
import { enemyStretch } from './enemy-stretch';
import { SHIELD_SPRITES, ShieldView } from './shield-view';
import { Silhouette } from './silhouette';
import { WalkCycle } from './walk-cycle';
import { WeaponView } from './weapon-view';

/** Cada tipo se llama igual que su PNG. */
const spriteOf = (kind: string) => `enemigos/${kind}`;

/** Los de todos los tipos, para cargarlos antes de empezar. */
export function enemySprites({ enemies }: GameContent): string[] {
  const hasShields = Object.values(enemies.kinds).some(({ shield }) => shield);
  return [...Object.keys(enemies.kinds).map(spriteOf), ...(hasShields ? SHIELD_SPRITES : [])];
}

const PIXELS_PER_RUN_FRAME = 9;
const APPEAR_TICKS = 12;
const AIM_DEPTH = ENEMY_BULLET_DEPTH - 1;
/** Distinta de la de los personajes: detrás de una plataforma hay que saber quién es quién. */
const HIDDEN_COLOR = 0xff7a6b;
/** El verde del ácido, mientras lo corroe. */
const CORRODED_COLOR = 0x86e04a;
const NO_TINT = 0xffffff;

interface View {
  tick: number;
  content: GameContent;
  covers: readonly Cover[];
}

/** El dibujo del arma de los que disparan: el mismo que el de los jugadores. */
const WEAPON = 'smg';
/** Mientras avisa, su bala crece en la punta del arma. */
const AIM_SCALE = { from: 0.3, to: 1.3 };

interface Layer {
  name: string;
  image: Phaser.GameObjects.Image;
  hidden: Silhouette;
}

class EnemyView {
  /** El cuerpo y, si tiene, los brazos, que van encima del arma. */
  readonly #layers: readonly Layer[];
  readonly #weapon: WeaponView | null;
  readonly #aim: Phaser.GameObjects.Image | null;
  readonly #shield: ShieldView | null;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #walk = new WalkCycle(PIXELS_PER_RUN_FRAME);
  readonly #bornAt: number;
  #blockedAt = -1;

  constructor(
    scene: Phaser.Scene,
    sprites: SpriteLibrary,
    { kind, tick, content }: { kind: string; tick: number; content: EnemyContent },
  ) {
    const armed = content.gun !== undefined;
    this.#shadow = addShadow(scene);
    this.#shield = content.shield ? new ShieldView(scene, sprites) : null;
    const addLayer = (name: string): Layer => {
      const image = scene.add.image(0, 0, name);
      sprites.apply(image, name);
      return { name, image, hidden: new Silhouette(scene, HIDDEN_COLOR) };
    };
    // A la misma altura en la pantalla, se dibuja encima lo que se creó después.
    const [body = spriteOf(kind), ...arms] = sprites.layersOf(spriteOf(kind));
    const bodyLayer = addLayer(body);
    this.#weapon = armed
      ? new WeaponView(scene, sprites, { isHeld: arms.length > 0, isEnemy: true })
      : null;
    this.#layers = [bodyLayer, ...arms.map(addLayer)];
    this.#aim = armed ? scene.add.image(0, 0, ENEMY_BULLET_SPRITE).setDepth(AIM_DEPTH) : null;
    if (this.#aim) sprites.apply(this.#aim, ENEMY_BULLET_SPRITE);
    this.#bornAt = tick;
  }

  update(enemy: EnemyState, position: DrawPosition, view: View & { sprites: SpriteLibrary }): void {
    const { tick, content, covers, sprites } = view;
    const { x, y, height } = position;
    const at = { x: Math.round(x), y: Math.round(y) };
    const { players } = content;
    const enemyContent = contentOf(enemy, content);
    const inTheAir = enemy.motion.type === 'airborne' || enemy.motion.type === 'falling';
    const pose = this.#walk.pose(position, { tick, inTheAir });
    const stretch = enemyStretch(enemy.motion, enemyContent);
    const size = Math.min(1, (tick - this.#bornAt + 1) / APPEAR_TICKS);
    const scale = { x: stretch.x * size, y: stretch.y * size };
    const tint = enemy.corrosion ? CORRODED_COLOR : NO_TINT;
    for (const { name, image, hidden } of this.#layers) {
      image
        .setFrame(sprites.frame(name, directionName(enemy.facing), pose))
        .setPosition(at.x, Math.round(at.y - height))
        .setDepth(y)
        .setScale(scale.x, scale.y);
      if (!isFlashing(image)) image.setTint(tint);
      const { x: left, y: top } = image.getTopLeft();
      const { displayWidth: width, displayHeight } = image;
      const body = { x: left, y: top, width, height: displayHeight, depth: y };
      hidden.show(image, coveredParts(body, covers));
    }
    const feet = { x: at.x, y: Math.round(at.y - height) };
    this.#shield?.update({ facing: enemy.facing, feet, depth: y, scale, tint });
    const hand = { x: at.x, y: Math.round(at.y - height) - players.handHeight };
    this.#weapon?.update(WEAPON, enemy.facing, hand, y);
    this.#weapon?.show(size === 1, 1);
    this.#showAim(enemy, enemyContent, hand);
    placeShadow(
      this.#shadow,
      { ...enemy, radius: enemyContent.bodyRadius },
      { room: content.room, at },
    );
  }

  /** Está por disparar: hay que poder verlo venir. */
  #showAim({ gun: state, facing }: EnemyState, { gun }: EnemyContent, hand: Vector): void {
    if (!this.#aim) return;
    const aiming = state?.aiming ?? null;
    this.#aim.setVisible(aiming !== null);
    if (aiming === null || !gun) return;
    const progress = 1 - aiming / secondsToTicks(gun.warning);
    this.#aim
      .setScale(AIM_SCALE.from + (AIM_SCALE.to - AIM_SCALE.from) * progress)
      .setPosition(hand.x + facing.x * gun.muzzleDistance, hand.y + facing.y * gun.muzzleDistance);
  }

  flash(): void {
    for (const { image } of this.#layers) flash(image);
  }

  /** Varios golpes en un mismo paso se ven como uno. */
  block(tick: number): void {
    if (this.#blockedAt === tick) return;
    this.#blockedAt = tick;
    this.#shield?.block();
  }

  destroy(): void {
    for (const { image, hidden } of this.#layers) {
      image.destroy();
      hidden.destroy();
    }
    this.#shadow.destroy();
    this.#shield?.destroy();
    this.#weapon?.destroy();
    this.#aim?.destroy();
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
      this.#viewOf(enemy, view).update(enemy, drawPosition(enemy), {
        ...view,
        sprites: this.#sprites,
      });
    }
  }

  hit(id: number): void {
    this.#views.get(id)?.flash();
  }

  /** Su escudo frenó un golpe. */
  block(id: number, tick: number): void {
    this.#views.get(id)?.block(tick);
  }

  #viewOf(enemy: EnemyState, { tick, content }: View): EnemyView {
    const { id, kind } = enemy;
    const existing = this.#views.get(id);
    if (existing) return existing;
    const created = new EnemyView(this.#scene, this.#sprites, {
      ...{ kind, tick, content: contentOf(enemy, content) },
    });
    this.#views.set(id, created);
    return created;
  }
}
