import Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { SimulationEvent } from '../../core/simulation/events';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { playEffect } from '../effects/play-effect';
import { StainsView } from './stains-view';

interface Impact {
  effect: string;
  /** Lo que queda en el piso. Lo que mancha cae abajo del tiro, y lo demás se ve donde pegó. */
  stain?: string;
}

/** Lo que se ve donde pega un tiro, según su pieza. Las que no están no muestran nada. */
const IMPACTS: Partial<Record<string, Impact>> = {
  saw: { effect: 'efectos/saw_spark' },
  acid: { effect: 'efectos/acid_splash', stain: 'efectos/acid_stain' },
  lava: { effect: 'efectos/lava_splash', stain: 'efectos/lava_stain' },
};

export const IMPACT_SPRITES = Object.values(IMPACTS).flatMap((impact) =>
  impact ? [impact.effect, ...(impact.stain === undefined ? [] : [impact.stain])] : [],
);

type BulletHit = Extract<SimulationEvent, { type: 'bulletHit' }>;

/** Muestra dónde pegan los tiros. */
export class ImpactsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #stains: StainsView;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
    this.#stains = new StainsView(scene, sprites);
  }

  show({ piece, position, height, size }: BulletHit, { players, room }: GameContent): void {
    const impact = IMPACTS[piece];
    if (!impact) return;
    const { effect: sprite, stain } = impact;
    const floor = { x: position.x, y: position.y - height };
    playEffect(this.#scene, this.#sprites, {
      sprite,
      position: stain === undefined ? { ...floor, y: floor.y - players.handHeight } : floor,
      scale: size,
      variant: Phaser.Math.Between(0, this.#sprites.variants(sprite) - 1),
      // Dura un instante: se ve siempre, aunque pegue detrás de algo.
      depth: position.y + room.height,
    });
    if (stain !== undefined) this.#stains.add({ sprite: stain, position: floor, size }, room);
  }

  /** La sala cambió: el piso está limpio. */
  clear(): void {
    this.#stains.clear();
  }
}
