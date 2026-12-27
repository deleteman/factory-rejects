import Phaser from 'phaser';
import { BootScene } from './game/scenes/boot-scene';

new Phaser.Game({
  type: Phaser.AUTO,
  width: 640,
  height: 360,
  backgroundColor: '#1a1720',
  pixelArt: true,
  scale: { zoom: Phaser.Scale.MAX_ZOOM },
  scene: [BootScene],
});
