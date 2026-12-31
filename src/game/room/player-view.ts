import Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { PlayerState } from '../../core/simulation/simulation-state';
import type { DrawPosition } from '../loop/simulation-runner';
import { directionName } from '../sprites/direction';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { landingHeight } from '../../core/simulation/comeback';
import { isDown } from '../../core/simulation/health';
import { activeWeapon } from '../../core/simulation/weapons/weapons';
import { comfort } from '../effects/comfort';
import { Footfalls } from '../sound/footfalls';
import { biteStretch } from './bite-stretch';
import type { Cover } from './covered-parts';
import { dropLook } from './drop-look';
import { FeetRing } from './feet-ring';
import { addShadow, placeShadow } from './ground-shadow';
import { healTint, hurtLook, scaldTint, type HurtLook } from './hurt-look';
import { jumpStretch } from './jump-stretch';
import { MarkedPiece } from './marked-piece';
import { Silhouette } from './silhouette';
import { WalkCycle } from './walk-cycle';
import { WeaponView } from './weapon-view';

// El prototipo tiene dos personajes. Elegir con quién se juega llega en la fase 10.
// `stride` sale de mirar su dibujo: uno corre a los saltitos y el otro tiene dos piernas.
const CHARACTERS = [
  { sprite: 'personajes/jitters', stride: { every: 8, at: 4 } },
  { sprite: 'personajes/tantrum', stride: { every: 4, at: 2 } },
] as const;

export const CHARACTER_SPRITES: readonly string[] = CHARACTERS.map(({ sprite }) => sprite);

const PIXELS_PER_RUN_FRAME = 13;
const FLASH_COLOR = 0xffffff;
const DOWN_COLOR = 0x8a8496;
// Al acostarse gira sobre los pies: así queda centrado en su lugar.
const DOWN_SHIFT = { x: -14, y: 4 };

/** Cayendo del cielo ya viene parado. */
/** Recién se suma: hasta que cae del cielo, solo se ve su haz. */
const ABSENT: HurtLook = { flash: false, alpha: 0, fallen: 0 };
const STANDING: HurtLook = { flash: false, alpha: 1, fallen: 0 };

function lookOf(
  player: PlayerState,
  { dropping, hitAgo }: { dropping: boolean; hitAgo: number },
): HurtLook {
  if (dropping) return STANDING;
  return typeof player.comeback?.arriving === 'number' ? ABSENT : hurtLook(player, hitAgo);
}

interface Layer {
  name: string;
  image: Phaser.GameObjects.Image;
  hidden: Silhouette;
}

/** Lo que se ve de un jugador: la sombra, el óvalo de los pies, el cuerpo, el arma y, si tiene, los brazos encima. */
export class PlayerView {
  readonly #sprites: SpriteLibrary;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #camera: Phaser.Cameras.Scene2D.Camera;
  readonly #ring: FeetRing;
  readonly #layers: readonly Layer[];
  readonly #weapon: WeaponView;
  readonly #hiddenWeapon: Silhouette;
  readonly #marked: MarkedPiece;
  readonly #walk = new WalkCycle(PIXELS_PER_RUN_FRAME);
  readonly #feet: Footfalls;

  #hitAt = -Infinity;
  #bittenAt = -Infinity;
  #healedAt = -Infinity;
  /** El último charco que lo lastimó. */
  #scalded = { kind: '', at: -Infinity };

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary, id: PlayerState['id']) {
    this.#sprites = sprites;
    this.#shadow = addShadow(scene);
    this.#camera = scene.cameras.main;
    this.#ring = new FeetRing(scene, sprites, id);
    this.#marked = new MarkedPiece(scene, sprites);
    const { sprite: character, stride } = CHARACTERS[id % CHARACTERS.length] ?? CHARACTERS[0];
    this.#feet = new Footfalls(stride);
    const addLayer = (layer: string): Layer => {
      const name = sprites.forPlayer(layer, id);
      const image = scene.add.image(0, 0, name);
      sprites.apply(image, name);
      return { name, image, hidden: new Silhouette(scene) };
    };
    // A la misma altura en la pantalla, se dibuja encima lo que se creó después.
    const [body = character, ...arms] = sprites.layersOf(character);
    const bodyLayer = addLayer(body);
    this.#weapon = new WeaponView(scene, sprites, {
      isHeld: arms.length > 0,
      border: sprites.playerBorder(id),
    });
    this.#hiddenWeapon = new Silhouette(scene);
    this.#layers = [bodyLayer, ...arms.map(addLayer)];
  }

  /** Le pegaron en ese paso. */
  hit(tick: number): void {
    this.#hitAt = tick;
  }

  /** Agarró vida en ese paso. */
  heal(tick: number): void {
    this.#healedAt = tick;
  }

  /** Está pisando un charco. */
  scald(kind: string, tick: number): void {
    this.#scalded = { kind, at: tick };
  }

  /** Se comió una pieza en ese paso. */
  bite(tick: number): void {
    this.#bittenAt = tick;
  }

  /** Devuelve cómo suenan sus pies en este cuadro, si suenan. */
  update(
    player: PlayerState,
    drawn: DrawPosition,
    view: { tick: number; content: GameContent; covers: readonly Cover[] },
  ): ReturnType<Footfalls['update']> {
    const support = player.comeback ? landingHeight(player.comeback.mark, view.content) : 0;
    const dropping = dropLook(player, view.content, { support, screenTop: this.#camera.scrollY });
    const position = { ...drawn, ...dropping };
    const { x, y, height } = position;
    const direction = directionName(player.facing);
    const { type } = player.motion;
    const inTheAir = type === 'airborne' || type === 'falling';
    const pose = this.#walk.pose(position, { tick: view.tick, inTheAir });
    const jump = jumpStretch(player.motion, view.content.players);
    const bite = biteStretch(view.tick - this.#bittenAt);
    const stretch = { x: jump.x * bite.x, y: jump.y * bite.y };
    // La cámara va en píxeles enteros: si el personaje no, temblaría contra el piso.
    const [column, ground] = [Math.round(x), Math.round(y)];
    const { room, players } = view.content;
    const at = { x: column, y: ground };
    placeShadow(this.#shadow, { position, height, radius: players.bodyRadius }, { room, at });
    const look = lookOf(player, { dropping: dropping !== null, hitAgo: view.tick - this.#hitAt });
    const upright = look.fallen === 0 && look !== ABSENT;
    this.#shadow.setVisible(look !== ABSENT);
    const visible = upright && !dropping;
    this.#ring.update(player, this.#shadow, { ...view, visible });
    const tint = healTint(view.tick - this.#healedAt) ?? scaldTint(this.#scalded, view.tick);
    for (const { name, image } of this.#layers) {
      image.setFrame(this.#sprites.frame(name, direction, pose));
      // El que está más abajo en la pantalla está más cerca, y tapa a los demás.
      image
        .setPosition(
          column + Math.round(DOWN_SHIFT.x * look.fallen),
          Math.round(ground - height + DOWN_SHIFT.y * look.fallen),
        )
        .setDepth(y)
        .setScale(stretch.x, stretch.y)
        .setAngle(90 * look.fallen)
        .setAlpha(look.alpha);
      paint(image, look, tint);
    }
    const hand = { x: column, y: Math.round(ground - height) - view.content.players.handHeight };
    this.#weapon.update(player.active, player.facing, hand, y);
    const weapon = activeWeapon(player);
    const armed = weapon !== null;
    const marked = visible ? weapon?.pieces[weapon.marked ?? -1] : undefined;
    this.#marked.update(marked, { x: column, y: ground - height }, view.tick);
    this.#weapon.show(upright && armed, look.alpha);
    if (upright) this.#showCovered(y, view.covers, armed);
    else this.#hideCovered();
    return this.#feet.update({ pose, inTheAir, isDown: isDown(player) });
  }

  destroy(): void {
    for (const { image, hidden } of this.#layers) {
      image.destroy();
      hidden.destroy();
    }
    for (const part of [this.#shadow, this.#ring, this.#marked, this.#weapon, this.#hiddenWeapon]) {
      part.destroy();
    }
  }

  #hideCovered(): void {
    for (const { hidden } of this.#layers) hidden.hide();
    this.#hiddenWeapon.hide();
  }

  /** Lo que tapa una plataforma o una prensa se ve como silueta. */
  #showCovered(depth: number, covers: readonly Cover[], armed: boolean): void {
    if (!armed) this.#hiddenWeapon.hide();
    for (const { image, hidden } of [
      ...this.#layers,
      ...(armed ? [{ image: this.#weapon.image, hidden: this.#hiddenWeapon }] : []),
    ]) {
      hidden.update(image, depth, covers);
    }
  }
}

function paint(
  image: Phaser.GameObjects.Image,
  { flash, fallen }: HurtLook,
  tint: number | null,
): void {
  if (flash && comfort.flash > 0) image.setTint(FLASH_COLOR).setTintMode(Phaser.TintModes.FILL);
  else if (fallen > 0) image.setTint(DOWN_COLOR).setTintMode(Phaser.TintModes.MULTIPLY);
  else if (tint !== null) image.setTint(tint).setTintMode(Phaser.TintModes.MULTIPLY);
  else image.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
}
