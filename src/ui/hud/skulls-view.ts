import type Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { HUD_DEPTH, SKULL_DEPTH } from '../styles';
import { flightPoint, type ShownSkull } from './skull-flights';

const SKULLS = { large: 'streak/calavera', small: 'streak/calavera_chica' } as const;
/** Una mancha redonda y blanca, que se tiñe con el color de quien ganó la calavera. */
const TRAIL_SPRITE = 'balas/brillo';
export const SKULL_SPRITES: readonly string[] = [...Object.values(SKULLS), TRAIL_SPRITE];

/** Copias de la mancha, cada vez más chicas. `gap` es cuánto camino hay entre una y otra. */
const TRAILS = {
  large: { copies: 12, gap: 0.022, scale: 0.62 },
  small: { copies: 8, gap: 0.018, scale: 0.46 },
};
/** Cerca del panel pasa por encima: si no, se metería atrás justo al llegar. */
const LANDING_DISTANCE = 70;

export interface SkullStage {
  tick: number;
  /** La esquina de la sala que se ve. */
  scroll: Vector;
  targetOf: (id: PlayerId) => Vector;
}

/** Dibuja las calaveras que vuelan de cada enemigo muerto al número de quien ganó la baja. */
export class SkullsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #skulls: Phaser.GameObjects.Image[] = [];
  readonly #trails: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(shown: readonly ShownSkull[], { tick, scroll, targetOf }: SkullStage): void {
    let trails = 0;
    for (const [index, { playerId, small, at, progress }] of shown.entries()) {
      const size = small ? 'small' : 'large';
      const color = this.#sprites.playerColor(playerId);
      const start = { x: at.x - scroll.x, y: at.y - scroll.y };
      const end = targetOf(playerId);
      const { x, y } = flightPoint(start, end, progress);
      const landing = Math.hypot(end.x - x, end.y - y) < LANDING_DISTANCE;
      const depth = landing ? HUD_DEPTH + 1 : SKULL_DEPTH;
      const image = this.#imageAt(this.#skulls, index);
      const frame = this.#sprites.loopFrame(SKULLS[size], tick / TICKS_PER_SECOND);
      this.#sprites.apply(image, SKULLS[size], frame);
      place(image, { x, y }, { color, depth: depth + 0.5 });
      const { copies, gap, scale } = TRAILS[size];
      for (let copy = 1; copy <= copies; copy++) {
        const behind = progress - copy * gap;
        if (behind <= 0) break;
        const mark = this.#imageAt(this.#trails, trails++);
        this.#sprites.apply(mark, TRAIL_SPRITE);
        const strength = 1 - copy / (copies + 1);
        place(mark, flightPoint(start, end, behind), { color, depth });
        // Se apaga menos de lo que se achica: a esta velocidad, una estela tenue no se ve.
        mark.setScale(scale * strength).setAlpha(Math.sqrt(strength));
      }
    }
    for (const image of [...this.#skulls.slice(shown.length), ...this.#trails.slice(trails)]) {
      image.setVisible(false);
    }
  }

  #imageAt(images: Phaser.GameObjects.Image[], index: number): Phaser.GameObjects.Image {
    const existing = images[index];
    if (existing) return existing;
    const image = this.#scene.add.image(0, 0, TRAIL_SPRITE).setScrollFactor(0);
    images.push(image);
    return image;
  }
}

function place(
  image: Phaser.GameObjects.Image,
  { x, y }: Vector,
  { color, depth }: { color: number; depth: number },
): void {
  image.setPosition(Math.round(x), Math.round(y)).setTint(color).setDepth(depth).setVisible(true);
}
