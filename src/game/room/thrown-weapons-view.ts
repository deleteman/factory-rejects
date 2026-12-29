import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { ThrownWeaponState } from '../../core/simulation/simulation-state';
import { secondsToTicks } from '../../core/simulation-constants';
import type { DrawPosition } from '../loop/simulation-runner';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { BorderedWeapon } from './bordered-weapon';
import { addShadow, placeShadow } from './ground-shadow';

const TURNS_PER_FLIGHT = 1.5;
const LIGHT_BEHIND = 0.0004;

interface Shown {
  weapon: BorderedWeapon;
  shadow: Phaser.GameObjects.Image;
}

/** Las armas tiradas, girando en el aire, con el borde del color de quien las tiró. */
export class ThrownWeaponsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #shown = new Map<ThrownWeaponState, Shown>();

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  update(
    thrown: readonly ThrownWeaponState[],
    { room, throwing }: GameContent,
    drawPosition: (weapon: ThrownWeaponState) => DrawPosition,
  ): void {
    for (const [state, { weapon, shadow }] of this.#shown) {
      if (thrown.includes(state)) continue;
      weapon.destroy();
      shadow.destroy();
      this.#shown.delete(state);
    }
    for (const state of thrown) {
      const { weapon, shadow } = this.#viewOf(state);
      const position = drawPosition(state);
      const at = { x: Math.round(position.x), y: Math.round(position.y) };
      placeShadow(shadow, { ...state, radius: throwing.radius }, { room, at });
      const side = state.facing.x < 0 ? -1 : 1;
      const angle =
        Math.atan2(state.facing.y, state.facing.x) +
        side * TURNS_PER_FLIGHT * 2 * Math.PI * (state.ticks / secondsToTicks(throwing.duration));
      weapon.place(
        state.chassis,
        { x: Math.cos(angle), y: Math.sin(angle) },
        {
          ...{ x: at.x, y: Math.round(position.y - position.height) },
          // Vuela sobre las coberturas: nada de la sala la tapa.
          ...{
            depth: position.y + room.height,
            lightDepth: position.y + room.height - LIGHT_BEHIND,
          },
        },
      );
    }
  }

  #viewOf(state: ThrownWeaponState): Shown {
    const existing = this.#shown.get(state);
    if (existing) return existing;
    const color = this.#sprites.playerColor(state.playerId);
    const created = {
      shadow: addShadow(this.#scene),
      weapon: new BorderedWeapon(this.#scene, this.#sprites, color),
    };
    this.#shown.set(state, created);
    return created;
  }
}
