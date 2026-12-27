import Phaser from 'phaser';
import { CHARACTER_SPRITES, SHADOW_SPRITE } from '../room/player-view';
import { FLOOR_SPRITE } from '../room/room-floor';
import { SpriteLibrary } from '../sprites/sprite-library';

/** Primera escena: carga los sprites y pasa a la sala. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    const sprites = new SpriteLibrary(this.game);
    this.game.events.once(Phaser.Core.Events.DESTROY, sprites.watch());
    void this.#start(sprites);
  }

  async #start(sprites: SpriteLibrary): Promise<void> {
    await sprites.load([FLOOR_SPRITE, SHADOW_SPRITE, ...CHARACTER_SPRITES]);
    this.scene.start('room', { sprites });
  }
}
