import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { PlayerState } from '../../core/simulation/simulation-state';
import type { DrawPosition } from '../loop/simulation-runner';
import { directionName } from '../sprites/direction';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { coveredParts } from './covered-parts';
import { addShadow, placeShadow } from './ground-shadow';
import { jumpStretch } from './jump-stretch';
import { Silhouette } from './silhouette';
import { WalkCycle } from './walk-cycle';
import { WeaponView } from './weapon-view';

// El prototipo tiene dos personajes. Elegir con quién se juega llega en la fase 10.
const CHARACTERS = ['personajes/jitters', 'personajes/tantrum'] as const;

export const CHARACTER_SPRITES: readonly string[] = CHARACTERS;
const PIXELS_PER_RUN_FRAME = 13;
interface Layer {
  name: string;
  image: Phaser.GameObjects.Image;
  hidden: Silhouette;
}

/** Lo que se ve de un jugador: la sombra, el cuerpo, el arma y, si tiene, los brazos encima. */
export class PlayerView {
  readonly #sprites: SpriteLibrary;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #layers: readonly Layer[];
  readonly #weapon: WeaponView;
  readonly #hiddenWeapon: Silhouette;
  readonly #walk = new WalkCycle(PIXELS_PER_RUN_FRAME);

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, id: PlayerState['id']) {
    this.#sprites = sprites;
    this.#shadow = addShadow(scene);
    const character = CHARACTERS[id % CHARACTERS.length] ?? CHARACTERS[0];
    const addLayer = (name: string): Layer => {
      const image = scene.add.image(0, 0, name);
      sprites.apply(image, name);
      return { name, image, hidden: new Silhouette(scene) };
    };
    // A la misma altura en la pantalla, se dibuja encima lo que se creó después.
    const [body = character, ...arms] = sprites.layersOf(character);
    const bodyLayer = addLayer(body);
    this.#weapon = new WeaponView(scene, sprites, arms.length > 0);
    this.#hiddenWeapon = new Silhouette(scene);
    this.#layers = [bodyLayer, ...arms.map(addLayer)];
  }

  update(
    player: PlayerState,
    position: DrawPosition,
    view: { tick: number; content: GameContent },
  ): void {
    const { x, y, height } = position;
    const direction = directionName(player.facing);
    const { type } = player.motion;
    const inTheAir = type === 'airborne' || type === 'falling';
    const pose = this.#walk.pose(position, { tick: view.tick, inTheAir });
    const stretch = jumpStretch(player.motion, view.content.players);
    // La cámara va en píxeles enteros: si el personaje no, temblaría contra el piso.
    const [column, ground] = [Math.round(x), Math.round(y)];
    const { room, players } = view.content;
    const at = { x: column, y: ground };
    placeShadow(this.#shadow, { ...player, radius: players.bodyRadius }, { room, at });
    for (const { name, image } of this.#layers) {
      image.setFrame(this.#sprites.frame(name, direction, pose));
      // El que está más abajo en la pantalla está más cerca, y tapa a los demás.
      image
        .setPosition(column, Math.round(ground - height))
        .setDepth(y)
        .setScale(stretch.x, stretch.y);
    }
    const hand = { x: column, y: Math.round(ground - height) - view.content.players.handHeight };
    this.#weapon.update(player.facing, hand, y);
    this.#showCovered(y, view.content);
  }

  /** Lo que tapa una plataforma se ve como silueta. */
  #showCovered(depth: number, { room, players }: GameContent): void {
    for (const { image, hidden } of [
      ...this.#layers,
      { image: this.#weapon.image, hidden: this.#hiddenWeapon },
    ]) {
      const { x: left, y: top } = image.getTopLeft();
      const body = { x: left, y: top, width: image.displayWidth, height: image.displayHeight };
      hidden.show(image, coveredParts({ ...body, depth }, room.platforms, players.bodyRadius));
    }
  }
}
