import Phaser from 'phaser';

/** Primera escena. En la fase 0 pasa a cargar los datos y los PNG. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }
}
