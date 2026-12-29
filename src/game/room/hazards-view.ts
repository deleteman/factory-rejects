import Phaser from 'phaser';
import type { Room, RoomHazard } from '../../core/content/room-schema';
import type { GameContent } from '../../core/content/schemas';
import { ticksSinceStrike } from '../../core/simulation/hazards/presses';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { PLATFORM_SHADOW } from './platform-tiles';
import { pressLook } from './press-look';
import { HAZARD_DEPTH, SHADOW_DEPTH } from './room-depth';

const BELT = 'escenario/conveyor_belt_run';
const PLATE = 'escenario/press_plate';
const PRESS = 'escenario/press';
/** Las púas de atrás se clavan más arriba que el borde de adelante de la placa. */
const PRESS_FRONT = 6;
const SHADOW_ALPHA = 0.4;
const ALERT = 0xc8323c;

/** Los sprites de los peligros que tiene esa sala. */
export function hazardSprites({ hazards }: Room): string[] {
  return hazards.flatMap(({ type }) => (type === 'belt' ? [BELT] : [PLATE, PRESS]));
}

interface PressImages {
  body: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  plate: Phaser.GameObjects.Image;
  bottom: number;
}

/** Las cintas y las prensas de la sala. */
export class HazardsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  #images: Phaser.GameObjects.Image[] = [];
  #belts: Phaser.GameObjects.Image[] = [];
  #presses: PressImages[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  show({ hazards }: Room): void {
    for (const image of this.#images) image.destroy();
    this.#images = [];
    this.#belts = [];
    this.#presses = [];
    for (const { type, area } of hazards) {
      if (type === 'belt') this.#belts.push(this.#add(BELT, area.x, area.y));
      else this.#presses.push(this.#addPress(area));
    }
  }

  update(tick: number, content: GameContent): void {
    const { belt, press } = content.hazards;
    const moved = Math.floor((tick * belt.speed) / TICKS_PER_SECOND);
    for (const image of this.#belts) {
      const frames = this.#sprites.framesOf(BELT, 'quieto');
      image.setFrame(frames[moved % frames.length] ?? 0);
    }
    if (this.#presses.length === 0) return;
    // El estado ya avanzó: el último paso que se jugó es el anterior.
    const { lift, alpha, shadow, alert } = pressLook(
      ticksSinceStrike(Math.max(0, tick - 1), content),
      press,
    );
    for (const images of this.#presses) {
      images.body.setY(Math.round(images.bottom - lift)).setAlpha(alpha);
      images.shadow.setAlpha(shadow * SHADOW_ALPHA);
      if (alert) images.plate.setTint(ALERT).setTintMode(Phaser.TintModes.FILL);
      else images.plate.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }
  }

  #addPress({ x, y, width, height }: RoomHazard['area']): PressImages {
    const plate = this.#add(PLATE, x, y);
    const shadow = this.#add(PLATFORM_SHADOW, x, y)
      .setOrigin(0, 0)
      .setDisplaySize(width, height)
      .setDepth(SHADOW_DEPTH);
    const bottom = y + height - PRESS_FRONT;
    const body = this.#add(PRESS, x + width / 2, bottom)
      .setOrigin(0.5, 1)
      .setDepth(y + height);
    return { body, shadow, plate, bottom };
  }

  #add(sprite: string, x: number, y: number): Phaser.GameObjects.Image {
    const image = this.#scene.add.image(x, y, sprite).setDepth(HAZARD_DEPTH);
    this.#sprites.apply(image, sprite);
    this.#images.push(image);
    return image;
  }
}
