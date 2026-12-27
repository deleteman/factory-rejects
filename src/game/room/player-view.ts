import type Phaser from 'phaser';
import { supportHeight } from '../../core/collision/room-solids';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerState } from '../../core/simulation/simulation-state';
import type { DrawPosition } from '../loop/simulation-runner';
import { directionName } from '../sprites/direction';
import type { AnimationStep, SpriteLibrary } from '../sprites/sprite-library';
import { coveredParts } from './covered-parts';
import { jumpStretch } from './jump-stretch';
import { Silhouette } from './silhouette';
import { WeaponView } from './weapon-view';

// El prototipo tiene dos personajes. Elegir con quién se juega llega en la fase 10.
const CHARACTERS = ['personajes/jitters', 'personajes/tantrum'] as const;

export const CHARACTER_SPRITES: readonly string[] = CHARACTERS;
export const SHADOW_SPRITE = 'efectos/sombra';

// Encima del piso y debajo de los personajes, que se ordenan por su altura en la pantalla.
const SHADOW_DEPTH = -0.5;
// Arriba de algo tiene que verse sobre eso, pero siempre detrás de su personaje.
const SHADOW_BEHIND = 0.001;
const PIXELS_PER_RUN_FRAME = 13;
const TICKS_PER_IDLE_FRAME = 10;
/** En el aire se queda en un cuadro con las piernas abiertas. */
const AIR_POSE: AnimationStep = { animation: 'correr', step: 2 };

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
  #distance = 0;
  #last: { x: number; y: number } | undefined;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, id: PlayerState['id']) {
    this.#sprites = sprites;
    this.#shadow = scene.add.image(0, 0, SHADOW_SPRITE).setDepth(SHADOW_DEPTH);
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
    const pose = this.#pose(player, position, view.tick);
    const stretch = jumpStretch(player.motion, view.content.players);
    // La cámara va en píxeles enteros: si el personaje no, temblaría contra el piso.
    const [column, ground] = [Math.round(x), Math.round(y)];
    this.#placeShadow(player, view.content, { x: column, y: ground });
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

  /** Marca siempre dónde va a caer: en el piso, o encima de una plataforma o una caja. */
  #placeShadow(player: PlayerState, { room, players }: GameContent, { x, y }: Vector): void {
    const { position, height } = player;
    const support = supportHeight(room, position, { radius: players.bodyRadius, height });
    this.#shadow
      .setPosition(x, y - Math.round(support))
      .setDepth(support > 0 ? position.y - SHADOW_BEHIND : SHADOW_DEPTH);
  }

  /** Las piernas avanzan con la distancia: si va más lento, también da pasos más lentos. */
  #pose(player: PlayerState, { x, y, moving }: DrawPosition, tick: number): AnimationStep {
    const last = this.#last ?? { x, y };
    this.#distance += Math.hypot(x - last.x, y - last.y);
    this.#last = { x, y };
    if (player.motion.type === 'airborne' || player.motion.type === 'falling') return AIR_POSE;
    if (moving) {
      return { animation: 'correr', step: Math.floor(this.#distance / PIXELS_PER_RUN_FRAME) };
    }
    return { animation: 'quieto', step: Math.floor(tick / TICKS_PER_IDLE_FRAME) };
  }
}
