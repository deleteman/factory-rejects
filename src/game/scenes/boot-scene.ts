import Phaser from 'phaser';
import { loadContent } from '../content/load-content';
import { bulletSprites } from '../room/bullets-view';
import { WEAPON_SPRITES } from '../room/bordered-weapon';
import { BONE_SPRITES } from '../room/bones-view';
import { BEAM_SPRITES } from '../room/drop-beam';
import { BLAST_SPRITE } from '../room/explosions-view';
import { FEET_RING_SPRITES } from '../room/feet-ring';
import { SHADOW_SPRITE } from '../room/ground-shadow';
import { IMPACT_SPRITES } from '../room/impacts-view';
import { CHARACTER_SPRITES } from '../room/player-view';
import { RAT_SPRITE } from '../room/rats-view';
import { roomSprites } from '../room/room-view';
import { PIECE_ICONS } from '../../ui/icons';
import { FONTS } from '../../ui/text/bitmap-font';
import { SpriteLibrary } from '../sprites/sprite-library';

/** Primera escena: carga los sprites y pasa a la sala. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.#useOneShader();
    const sprites = new SpriteLibrary(this.game);
    this.game.events.once(Phaser.Core.Events.DESTROY, sprites.watch());
    void this.#start(sprites);
  }

  /**
   * Phaser compila un shader por cada cantidad de imágenes distintas que junta en una tanda, la
   * primera vez que aparece: cada uno traba un cuadro unos 20 ms, en plena pelea. De a una imagen
   * por tanda hay más llamadas de dibujo, que cuestan mucho menos, y un solo shader.
   */
  #useOneShader(): void {
    const { renderer } = this.game;
    if (renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer) {
      renderer.renderNodes.setMaxParallelTextureUnits(1);
    }
  }

  async #start(sprites: SpriteLibrary): Promise<void> {
    const content = loadContent();
    await sprites.load([
      ...roomSprites(content.room),
      SHADOW_SPRITE,
      ...FEET_RING_SPRITES,
      ...WEAPON_SPRITES,
      ...BEAM_SPRITES,
      ...bulletSprites(content),
      ...IMPACT_SPRITES,
      BLAST_SPRITE,
      RAT_SPRITE,
      ...BONE_SPRITES,
      ...CHARACTER_SPRITES,
      PIECE_ICONS.large,
      ...Object.values(FONTS),
    ]);
    this.scene.start('room', { sprites, content });
  }
}
