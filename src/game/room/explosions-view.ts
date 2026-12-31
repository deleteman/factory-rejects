import type Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import type { SimulationEvent } from '../../core/simulation/events';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { playEffect } from '../effects/play-effect';
import { SHADOW_DEPTH } from './room-depth';

export const BLAST_SPRITE = 'efectos/blast';

type Explosion = Omit<Extract<SimulationEvent, { type: 'explosion' }>, 'type'>;

/** La que sale del arma se repite con cada disparo: tiene que dejar ver la pelea. */
const MUZZLE_ALPHA = 0.35;
/** Detrás de quien disparó, y también del borde claro de su arma. */
const BEHIND = 0.002;
/** Encima de las sombras, y debajo de todos los cuerpos. */
const ON_FLOOR = SHADOW_DEPTH + 0.01;

interface Shown extends Explosion {
  handHeight: number;
  /** Dónde está ahora quien disparó, si salió de su arma. */
  owner?: (() => Vector | undefined) | undefined;
}

/** Del tamaño de lo que alcanza. */
export function showExplosion(scene: Phaser.Scene, sprites: SpriteLibrary, shown: Shown): void {
  const { position, height, radius, handHeight, owner } = shown;
  playEffect(scene, sprites, {
    sprite: BLAST_SPRITE,
    position: { x: position.x, y: position.y - height - handHeight },
    scale: (2 * radius) / sprites.clip(BLAST_SPRITE).width,
    ...(owner ? muzzleLook(owner, height) : { depth: position.y + radius }),
  });
}

/**
 * Las demás tapan a los que alcanzan. La del arma no: quien juega se perdería a sí mismo con cada
 * disparo. Desde arriba de una plataforma no puede ir en el piso, porque la plataforma la taparía.
 */
function muzzleLook(
  owner: () => Vector | undefined,
  height: number,
): { depth: number; alpha: number; depthNow?: () => number | undefined } {
  const alpha = MUZZLE_ALPHA;
  if (height === 0) return { depth: ON_FLOOR, alpha };
  const depthNow = () => {
    const at = owner();
    return at && at.y - BEHIND;
  };
  return { depth: depthNow() ?? ON_FLOOR, alpha, depthNow };
}
