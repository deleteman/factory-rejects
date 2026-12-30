import Phaser from 'phaser';
import { SCREEN } from './core/framing/frame-group';
import { BootScene } from './game/scenes/boot-scene';
import { RoomScene } from './game/scenes/room-scene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  ...SCREEN,
  backgroundColor: '#1a1720',
  pixelArt: true,
  scale: { zoom: Phaser.Scale.MAX_ZOOM },
  scene: [BootScene, RoomScene],
});

// Phaser calcula el zoom una sola vez, al arrancar.
window.addEventListener('resize', () => {
  game.scale.getParentBounds();
  game.scale.setMaxZoom();
});
