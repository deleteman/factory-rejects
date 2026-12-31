import Phaser from 'phaser';
import { z } from 'zod';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import { bitmapFont, fontSheetSchema } from '../../ui/text/bitmap-font';
import type { DirectionName } from './direction';
import { playerBorder, playerColor, recolor } from './player-colors';
import { resolveSprites } from './resolve-sprites';
import { weaponFrame } from './weapon-frame';
import { SPRITE_CHANGED, type SpriteChange } from './sprite-change';

const sheetSchema = z.object({
  ancho: z.int().positive(),
  alto: z.int().positive(),
  columnas: z.int().positive(),
  ancla: z.tuple([z.number(), z.number()]),
  // Las armas no tienen filas por dirección ni animaciones: tienen un cuadro por ángulo.
  angulos: z.int().positive().optional(),
  // Los personajes nombran cada fila con su dirección. Las balas y los efectos solo dicen cuántas hay.
  filas: z.union([z.array(z.string()), z.int().positive()]).optional(),
  animaciones: z
    .object({
      quieto: z.array(z.int()).min(1),
      correr: z.array(z.int()).min(1).optional(),
      // De los charcos.
      aparecer: z.array(z.int()).min(1).optional(),
      apagarse: z.array(z.int()).min(1).optional(),
    })
    .optional(),
  /** De los que se animan solos, como los efectos. */
  cuadrosPorSegundo: z.number().positive().optional(),
  /** Cuántos dibujos distintos de lo mismo trae, para elegir uno al azar. */
  variantes: z.int().positive().optional(),
  /** Cómo se ve una pieza según lo que le pasa. */
  cuadros: z.record(z.string(), z.int().nonnegative()).optional(),
  /** Las que trae una hoja de letras. El resto de sus datos los lee `bitmapFont`. */
  letras: z.string().optional(),
  /** De un marco que se estira, cuánto miden sus esquinas, que quedan quietas. */
  borde: z.int().positive().optional(),
  /** PNG de la capa de brazos, en la misma carpeta. */
  brazos: z.string().optional(),
});
type Sheet = z.infer<typeof sheetSchema>;
export type AnimationName = keyof NonNullable<Sheet['animaciones']>;

export interface AnimationStep {
  animation: AnimationName;
  /** Cuántos cuadros avanzó. Al pasar el último, vuelve a empezar. */
  step: number;
}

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

/** Los que se ven del color de quien los maneja. */
const PLAYER_SPRITES = 'personajes/';
/** El primero usa el PNG tal cual. */
const OTHER_PLAYERS: readonly PlayerId[] = [1, 2, 3];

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

  /** Carga los sprites, con su capa de brazos si tienen. */
  async load(names: readonly string[]): Promise<void> {
    await Promise.all(names.map((name) => this.#loadSprite(name)));
    const extraLayers = names.flatMap((name) => this.layersOf(name).slice(1));
    await Promise.all(extraLayers.map((name) => this.#loadSprite(name)));
  }

  /** Carga solo los que todavía no están. */
  async loadMissing(names: readonly string[]): Promise<void> {
    await this.load(names.filter((name) => !this.#game.textures.exists(name)));
  }

  /** Los sprites que forman un personaje, de atrás para adelante. */
  layersOf(name: string): string[] {
    const arms = this.#sheets.get(name)?.brazos;
    if (arms === undefined) return [name];
    return [name, name.replace(/[^/]+$/, arms.replace(/\.png$/, ''))];
  }

  /** Ese personaje, o una de sus capas, con los colores de un jugador. */
  forPlayer(name: string, id: PlayerId): string {
    return id === 0 ? name : `${name}@${id + 1}`;
  }

  /** El cuadro de una animación, mirando hacia esa dirección. */
  frame(name: string, direction: DirectionName, { animation, step }: AnimationStep): number {
    const sheet = this.#sheets.get(name);
    const row = Array.isArray(sheet?.filas) ? sheet.filas.indexOf(direction) : -1;
    if (!sheet || row < 0) return 0;
    const columns = sheet.animaciones?.[animation] ?? [0];
    return row * sheet.columnas + (columns[step % columns.length] ?? 0);
  }

  playerColor(id: PlayerId): number {
    return playerColor(sheetData.get('personajes/colores.json'), id);
  }

  playerBorder(id: PlayerId): number {
    return playerBorder(sheetData.get('personajes/colores.json'), id);
  }

  /** El cuadro de un arma con el caño hacia esa dirección. */
  weaponFrame(name: string, direction: Vector): number {
    const angles = this.#sheets.get(name)?.angulos;
    return angles === undefined ? 0 : weaponFrame(direction, angles);
  }

  /** El cuadro con ese nombre, como `avisa` en un barril rojo. */
  namedFrame(name: string, frame: string): number {
    const index = this.#sheets.get(name)?.cuadros?.[frame];
    if (index === undefined) throw new Error(`A ${name}.json le falta el cuadro ${frame}`);
    return index;
  }

  /** Los efectos son una tira de cuadros que pasa una vez. El ancho es el de un cuadro. */
  clip(name: string): { frames: number; perSecond: number; width: number } {
    const { columnas: frames, cuadrosPorSegundo: perSecond, ancho: width } =
      this.#sheets.get(name) ?? {};
    if (!frames || !perSecond || !width) throw new Error(`A ${name}.json le faltan sus cuadros`);
    return { frames, perSecond, width };
  }

  /** Cuántos dibujos distintos trae. En un efecto, cada uno es una fila de cuadros. */
  variants(name: string): number {
    return this.#sheets.get(name)?.variantes ?? 1;
  }

  /** Los cuadros de una de sus animaciones. */
  framesOf(name: string, animation: AnimationName): readonly number[] {
    const frames = this.#sheets.get(name)?.animaciones?.[animation];
    if (!frames) throw new Error(`A ${name}.json le falta la animación ${animation}`);
    return frames;
  }

  /** El cuadro que se ve en ese segundo, si se anima solo y sin fin. Si no, siempre el primero. */
  loopFrame(name: string, seconds: number): number {
    const { columnas = 1, cuadrosPorSegundo = 0 } = this.#sheets.get(name) ?? {};
    return Math.floor(seconds * cuadrosPorSegundo) % columnas;
  }

  /** Pone el sprite con su ancla, que es el punto donde pisa. */
  apply(image: Phaser.GameObjects.Image, name: string, frame: string | number = 0): void {
    const sheet = this.#sheets.get(name);
    image.setTexture(name, sheet ? frame : undefined);
    if (sheet) image.setOrigin(sheet.ancla[0] / sheet.ancho, sheet.ancla[1] / sheet.alto);
  }

  /** Suma el sprite a un grupo, con su ancla. */
  addTo(parent: Phaser.GameObjects.Container, name: string): Phaser.GameObjects.Image {
    const image = new Phaser.GameObjects.Image(parent.scene, 0, 0, name);
    this.apply(image, name);
    parent.add(image);
    return image;
  }

  /** Suma un marco estirado a ese tamaño. `x` e `y` son su esquina de arriba a la izquierda. */
  addFrameTo(
    parent: Phaser.GameObjects.Container,
    name: string,
    { x, y, width, height }: { x: number; y: number; width: number; height: number },
  ): Phaser.GameObjects.NineSlice {
    const border = this.#sheets.get(name)?.borde;
    if (border === undefined) throw new Error(`A ${name}.json le falta su borde`);
    // Sin el alto de las esquinas desde el principio, Phaser arma uno de tres partes y no lo cambia más.
    const frame = new Phaser.GameObjects.NineSlice(
      parent.scene,
      ...([x + width / 2, y + height / 2, name, 0, width, height] as const),
      ...([border, border, border, border] as const),
    );
    parent.add(frame);
    return frame;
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
    const image = await loadImage(url);
    this.#setTexture(name, image, sheet);
    if (name.startsWith(PLAYER_SPRITES)) {
      for (const id of OTHER_PLAYERS) {
        this.#setTexture(this.forPlayer(name, id), await this.#recolored(image, id), sheet);
      }
    }
    if (sheet?.letras !== undefined) this.#setFont(name, image, data);
  }

  /** El mismo dibujo con los colores de otro jugador. Sale del PNG, así que un retoque también vale. */
  async #recolored(image: HTMLImageElement, id: PlayerId): Promise<HTMLImageElement> {
    const { textures } = this.#game;
    const { width, height } = image;
    const canvas = textures.createCanvas(Phaser.Utils.String.UUID(), width, height);
    if (!canvas) throw new Error('No se pudo cambiar el color de un personaje');
    canvas.draw(0, 0, image, false);
    const pixels = canvas.getData(0, 0, width, height);
    recolor(pixels.data, sheetData.get('personajes/colores.json'), id);
    canvas.putData(pixels, 0, 0);
    const url = canvas.canvas.toDataURL();
    canvas.destroy();
    return loadImage(url);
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
    for (const object of this.#shownObjects()) {
      if (object instanceof Phaser.GameObjects.NineSlice && object.texture.key === name) {
        object.setTexture(name, 0).updateUVs();
      }
    }
  }

  /** Una hoja de letras también se registra como tipografía, con el mismo nombre. */
  #setFont(name: string, image: HTMLImageElement, data: unknown): void {
    const font = bitmapFont(name, fontSheetSchema.parse(data), image);
    // Sin el cuadro, Phaser usaría el primero, que es una sola letra.
    this.#game.cache.bitmapFont.add(name, { data: font, texture: name, frame: '__BASE' });
    for (const object of this.#shownObjects()) {
      if (object instanceof Phaser.GameObjects.BitmapText && object.font === name) {
        object.setFont(name);
      }
    }
  }

  #shownObjects(): Phaser.GameObjects.GameObject[] {
    // Lo que está en un grupo no figura en la lista de la escena.
    const inside = (object: Phaser.GameObjects.GameObject): Phaser.GameObjects.GameObject[] =>
      object instanceof Phaser.GameObjects.Container ? object.list.flatMap(inside) : [object];
    return this.#game.scene.getScenes(false).flatMap((scene) => scene.children.list.flatMap(inside));
  }

  #imagesShowing(name: string): Phaser.GameObjects.Image[] {
    return this.#shownObjects().filter(
      (object): object is Phaser.GameObjects.Image =>
        (object instanceof Phaser.GameObjects.Image ||
          object instanceof Phaser.GameObjects.Sprite) &&
        object.texture.key === name,
    );
  }
}
