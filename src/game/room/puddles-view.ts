import type Phaser from 'phaser';
import { overlaps } from '../../core/collision/collision';
import { roomSolids } from '../../core/collision/room-solids';
import type { GameContent } from '../../core/content/schemas';
import type { PuddleState } from '../../core/simulation/simulation-state';
import { puddleContentOf } from '../../core/simulation/puddles/under-feet';
import { secondsToTicks } from '../../core/simulation-constants';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { leavingFrame, puddleFrame, type PuddleFrames } from './puddle-look';
import { PUDDLE_DEPTH, raisedDepth } from './room-depth';

/** Encima de lo que lo sostiene, y detrás de cualquiera que lo pise. */
const ABOVE_SUPPORT = 0.001;

/** Cada tipo y tamaño se llama igual que su PNG. */
const spriteOf = ({ kind, size }: Pick<PuddleState, 'kind' | 'size'>) => `charcos/${kind}_${size}`;

export function puddleSprites({ puddles }: GameContent): string[] {
  const sizes = Object.keys(puddles.sizes) as PuddleState['size'][];
  return Object.keys(puddles.kinds).flatMap((kind) =>
    sizes.map((size) => spriteOf({ kind, size })),
  );
}

interface Shown {
  image: Phaser.GameObjects.Image;
  frames: PuddleFrames;
  /** En qué paso dejó de estar. `null` si sigue. */
  goneAt: number | null;
}

/** Dibuja los charcos: suma los que aparecen, y achica los que se van. */
export class PuddlesView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #shown = new Map<number, Shown>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    puddles: readonly PuddleState[],
    { tick, content }: { tick: number; content: GameContent },
  ): void {
    const active = new Set(puddles.map(({ id }) => id));
    for (const [id, shown] of this.#shown) if (!active.has(id)) this.#leave(id, shown, tick);
    for (const puddle of puddles) {
      const { position, height, ticks } = puddle;
      const { image, frames } = this.#shownFor(puddle);
      const duration = secondsToTicks(puddleContentOf(puddle, content).duration);
      image
        .setFrame(puddleFrame(frames, { ticks, duration }))
        .setPosition(Math.round(position.x), Math.round(position.y - height))
        .setDepth(depthOf(puddle, content));
    }
  }

  /** La sala cambió. */
  clear(): void {
    for (const { image } of this.#shown.values()) image.destroy();
    this.#shown.clear();
  }

  #leave(id: number, shown: Shown, tick: number): void {
    shown.goneAt ??= tick;
    const frame = leavingFrame(shown.frames, tick - shown.goneAt);
    if (frame !== null) {
      shown.image.setFrame(frame);
      return;
    }
    shown.image.destroy();
    this.#shown.delete(id);
  }

  #shownFor(puddle: PuddleState): Shown {
    const existing = this.#shown.get(puddle.id);
    if (existing) return existing;
    const sprite = spriteOf(puddle);
    const image = this.#scene.add.image(0, 0, sprite);
    this.#sprites.apply(image, sprite);
    const frames = {
      appear: this.#sprites.framesOf(sprite, 'aparecer'),
      still: this.#sprites.framesOf(sprite, 'quieto'),
      leave: this.#sprites.framesOf(sprite, 'apagarse'),
    };
    const created = { image, frames, goneAt: null };
    this.#shown.set(puddle.id, created);
    return created;
  }
}

function depthOf({ position, height }: PuddleState, { room, players }: GameContent): number {
  if (height === 0) return PUDDLE_DEPTH;
  const support = roomSolids(room).find(
    (solid) => solid.top === height && overlaps(position, 1, solid),
  );
  return support ? raisedDepth(support, players.bodyRadius) + ABOVE_SUPPORT : PUDDLE_DEPTH;
}
