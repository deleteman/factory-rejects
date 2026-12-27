import Phaser from 'phaser';
import { loadContent } from '../content/load-content';
import { NAIL_SPRITE } from '../room/bullets-view';
import { BONE_SPRITES } from '../room/bones-view';
import { SHADOW_SPRITE } from '../room/ground-shadow';
import { CHARACTER_SPRITES } from '../room/player-view';
import { RAT_SPRITE } from '../room/rats-view';
import { roomSprites } from '../room/room-view';
import { WEAPON_SPRITE } from '../room/weapon-view';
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
    const content = loadContent();
    await sprites.load([
      ...roomSprites(content.room),
      SHADOW_SPRITE,
      WEAPON_SPRITE,
      NAIL_SPRITE,
      RAT_SPRITE,
      ...BONE_SPRITES,
      ...CHARACTER_SPRITES,
    ]);
    this.scene.start('room', { sprites, content });
  }
}
