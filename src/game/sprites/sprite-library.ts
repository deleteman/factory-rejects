import Phaser from 'phaser';
import { z } from 'zod';
import { resolveSprites } from './resolve-sprites';
import { SPRITE_CHANGED, type SpriteChange } from './sprite-change';

const sheetSchema = z.object({
  ancho: z.int().positive(),
  alto: z.int().positive(),
  ancla: z.tuple([z.number(), z.number()]),
});
type Sheet = z.infer<typeof sheetSchema>;

const imageUrls = resolveSprites(
  import.meta.glob<string>('/sprites/*/**/*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);
const sheetData = resolveSprites(
  import.meta.glob('/sprites/*/**/*.json', { eager: true, import: 'default' }),
);

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Carga los sprites por nombre, como `personajes/jitters`, y los cambia en vivo al guardarlos. */
export class SpriteLibrary {
  readonly #game: Phaser.Game;
  readonly #sheets = new Map<string, Sheet>();

  constructor(game: Phaser.Game) {
    this.#game = game;
  }

  async load(names: readonly string[]): Promise<void> {
    await Promise.all(names.map((name) => this.#loadSprite(name)));
  }

  /** Pone el sprite con su ancla, que es el punto donde pisa. */
  apply(image: Phaser.GameObjects.Image, name: string, frame: string | number = 0): void {
    const sheet = this.#sheets.get(name);
    image.setTexture(name, sheet ? frame : undefined);
    if (sheet) image.setOrigin(sheet.ancla[0] / sheet.ancho, sheet.ancla[1] / sheet.alto);
  }

  /** Solo en desarrollo: escucha los archivos que se guardan. Devuelve cómo dejar de escuchar. */
  watch(): () => void {
    const onChange = (change: SpriteChange) => {
      this.#reload(change).catch((error: unknown) => {
        console.error(`sprites/${change.path}: no se pudo recargar, sigue la versión anterior.`, error);
      });
    };
    import.meta.hot?.on(SPRITE_CHANGED, onChange);
    return () => import.meta.hot?.off(SPRITE_CHANGED, onChange);
  }

  async #loadSprite(name: string): Promise<void> {
    const url = imageUrls.get(`${name}.png`);
    if (url === undefined) throw new Error(`No existe el sprite ${name}.png`);
    const data = sheetData.get(`${name}.json`);
    const sheet = data === undefined ? undefined : sheetSchema.parse(data);
    this.#setTexture(name, await loadImage(url), sheet);
  }

  async #reload({ path, url }: SpriteChange): Promise<void> {
    const name = path.replace(/\.(png|json)$/, '');
    if (path.endsWith('.json')) {
      sheetData.set(path, await (await fetch(url)).json());
    } else imageUrls.set(path, url);
    // Lo que no está en pantalla se lee del disco cuando haga falta.
    if (this.#game.textures.exists(name)) await this.#loadSprite(name);
  }

  #setTexture(name: string, image: HTMLImageElement, sheet: Sheet | undefined): void {
    // Los objetos en pantalla guardan la textura vieja: hay que buscarlos antes de borrarla.
    const shown = this.#imagesShowing(name).map((object) => ({ object, frame: object.frame.name }));
    const { textures } = this.#game;
    if (textures.exists(name)) textures.remove(name);

    if (sheet) {
      this.#sheets.set(name, sheet);
      textures.addSpriteSheet(name, image, { frameWidth: sheet.ancho, frameHeight: sheet.alto });
    } else textures.addImage(name, image);

    for (const { object, frame } of shown) {
      this.apply(object, name, textures.get(name).has(frame) ? frame : 0);
    }
  }

  #imagesShowing(name: string): Phaser.GameObjects.Image[] {
    return this.#game.scene
      .getScenes(false)
      .flatMap((scene) => scene.children.list)
      .filter(
        (object): object is Phaser.GameObjects.Image =>
          (object instanceof Phaser.GameObjects.Image ||
            object instanceof Phaser.GameObjects.Sprite) &&
          object.texture.key === name,
      );
  }
}
