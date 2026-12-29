import type Phaser from 'phaser';
import type { ChassisName } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { directionName } from '../sprites/direction';
import { BorderedWeapon } from './bordered-weapon';

// El borde claro que traen las hojas de los personajes, que por ahora son todas del jugador 1.
const LIGHT = 0xbdeffc;
// Detrás de su personaje, pero delante de la sombra.
const BEHIND = 0.0005;
const LIGHT_BEHIND = 0.0007;
// Del centro del cuerpo al mango: el que tiene brazos la agarra, y a los demás les flota al lado.
const HELD_DISTANCE = 12;
const FLOATING_DISTANCE = 16;

/** El arma de un personaje, que gira alrededor de él, con el mismo borde que los personajes. */
export class WeaponView {
  readonly #weapon: BorderedWeapon;
  readonly #distance: number;

  /** Las de los enemigos no llevan el borde claro, como ellos. */
  constructor(
    scene: Phaser.Scene,
    sprites: SpriteLibrary,
    { isHeld, isEnemy = false }: { isHeld: boolean; isEnemy?: boolean },
  ) {
    this.#weapon = new BorderedWeapon(scene, sprites, isEnemy ? null : LIGHT);
    this.#distance = isHeld ? HELD_DISTANCE : FLOATING_DISTANCE;
  }

  get image(): Phaser.GameObjects.Image {
    return this.#weapon.image;
  }

  show(visible: boolean, alpha: number): void {
    this.#weapon.show(visible, alpha);
  }

  destroy(): void {
    this.#weapon.destroy();
  }

  /** `hand` es el punto de la pantalla alrededor del que gira, y `depth`, la de su personaje. */
  update(chassis: ChassisName, facing: Vector, hand: Vector, depth: number): void {
    this.#weapon.place(chassis, facing, {
      x: Math.round(hand.x + facing.x * this.#distance),
      y: Math.round(hand.y + facing.y * this.#distance),
      // De espaldas, el arma queda del otro lado del cuerpo.
      depth: directionName(facing).startsWith('arriba') ? depth - BEHIND : depth,
      // Siempre detrás del cuerpo: así el arma y el personaje comparten un solo contorno claro.
      lightDepth: depth - LIGHT_BEHIND,
    });
  }
}
