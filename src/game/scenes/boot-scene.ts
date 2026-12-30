import Phaser from 'phaser';
import { loadContent } from '../content/load-content';
import { EFFECT_SPRITES } from '../effects/effects';
import { bulletSprites } from '../room/bullets-view';
import { WEAPON_SPRITES } from '../room/bordered-weapon';
import { BONE_SPRITES } from '../room/bones-view';
import { BEAM_SPRITES } from '../room/drop-beam';
import { FEET_RING_SPRITES } from '../room/feet-ring';
import { HEALTH_SPRITE } from '../room/health-drops-view';
import { SHADOW_SPRITE } from '../room/ground-shadow';
import { MARK_SPRITE } from '../room/comeback-marks-view';
import { CHARACTER_SPRITES } from '../room/player-view';
import { ENEMY_BULLET_SPRITE } from '../room/enemy-bullets-view';
import { enemySprites } from '../room/enemies-view';
import { puddleSprites } from '../room/puddles-view';
import { roomSprites } from '../room/room-view';
import { HUD_SPRITES } from '../../ui/hud/hud';
import { loadSounds } from '../sound/load-sounds';
import { SpriteLibrary } from '../sprites/sprite-library';
import type { RoomSceneData } from './room-scene';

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
    const loading = loadSounds(this.game);
    await sprites.load([
      ...roomSprites(content.room),
      SHADOW_SPRITE,
      ...FEET_RING_SPRITES,
      ...WEAPON_SPRITES,
      ...BEAM_SPRITES,
      HEALTH_SPRITE,
      MARK_SPRITE,
      ...bulletSprites(content),
      ...EFFECT_SPRITES,
      ...enemySprites(content),
      ENEMY_BULLET_SPRITE,
      ...puddleSprites(content),
      ...BONE_SPRITES,
      ...CHARACTER_SPRITES,
      ...HUD_SPRITES,
    ]);
    const data: RoomSceneData = { sprites, sounds: await loading, content };
    this.scene.start('room', data);
  }
}
