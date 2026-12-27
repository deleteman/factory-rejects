import Phaser from 'phaser';
import { SpriteLibrary } from '../sprites/sprite-library';

/** Primera escena. Muestra a los dos personajes quietos, hasta que exista la sala. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    const sprites = new SpriteLibrary(this.game);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, sprites.watch());
    void this.#showCharacters(sprites);
  }

  async #showCharacters(sprites: SpriteLibrary): Promise<void> {
    const shown = [
      { name: 'personajes/jitters', x: 260 },
      { name: 'personajes/tantrum', x: 380 },
      { name: 'personajes/tantrum_brazos', x: 380 },
    ];
    await sprites.load(shown.map(({ name }) => name));
    for (const { name, x } of shown) sprites.apply(this.add.image(x, 200, name), name);
  }
}
