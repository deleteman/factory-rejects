import Phaser from 'phaser';
import type { Vector } from '../../core/math/vector';
import type { SimulationEvent } from '../../core/simulation/events';
import { STAIN_DEPTH } from '../room/room-depth';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { comfort } from './comfort';
import { playEffect } from './play-effect';

const BLAST = 'efectos/blast';
const FLASH = 'efectos/destello';
const WAVE = 'efectos/onda';
const EMBER = 'efectos/brasa';
export const WEAPON_BLAST_SPRITES: readonly string[] = [BLAST, FLASH, WAVE, EMBER];

const WARM = 0xffe2a8;
// Encima de las manchas, y debajo de la sombra de los personajes.
const WAVE_DEPTH = STAIN_DEPTH + 0.01;
const EMBER_FLIGHT = { ms: 480, reach: 62, rise: 34 };

type WeaponExploded = Extract<SimulationEvent, { type: 'weaponExploded' }>;

/** De 0 a 1: cuánto cargador le quedaba, según cuántas veces ejecutó su cadena. */
function loadOf(executions: number, most: number): number {
  return Math.min(1, executions / most);
}

/** Cuánto sacude: una vacía apenas, y una llena con todo. */
export function weaponBlastForce(executions: number, most: number): number {
  return 0.45 + 0.5 * loadOf(executions, most);
}

/** El golpe de tirar: fuego, destello, brasas, y una onda en el piso del color de quien la tiró. */
export function showWeaponBlast(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { event, most, handHeight }: { event: WeaponExploded; most: number; handHeight: number },
): void {
  const { position, height, executions, playerId } = event;
  const load = loadOf(executions, most);
  const floor = { x: position.x, y: position.y - height };
  const center = { x: floor.x, y: floor.y - handHeight };
  const depth = position.y + 60;
  playEffect(scene, sprites, {
    ...{ sprite: WAVE, position: floor, scale: 0.8 + 0.7 * load },
    // En una plataforma, la onda corre por arriba de ella.
    ...{ depth: height > 0 ? position.y : WAVE_DEPTH, tint: sprites.playerColor(playerId) },
  });
  playEffect(scene, sprites, {
    ...{ sprite: BLAST, position: center, scale: 0.75 + 0.55 * load, depth },
  });
  if (comfort.flash > 0) {
    playEffect(scene, sprites, {
      ...{ sprite: FLASH, position: center, scale: 1 + 0.8 * load, depth: depth + 1 },
      ...{ tint: WARM, alpha: comfort.flash, glow: true },
    });
  }
  throwEmbers(scene, sprites, { from: center, count: 5 + Math.round(9 * load), depth });
}

/** El golpe de volver del cielo: una onda de su color, justo hasta donde les pega a los enemigos. */
export function showLanding(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { playerId, position, height, radius }: Extract<SimulationEvent, { type: 'playerReturned' }>,
): void {
  const floor = { x: position.x, y: position.y - height };
  const depth = height > 0 ? position.y : WAVE_DEPTH;
  playEffect(scene, sprites, {
    ...{ sprite: WAVE, position: floor, scale: (2 * radius) / sprites.clip(WAVE).width, depth },
    tint: sprites.playerColor(playerId),
  });
  throwEmbers(scene, sprites, { from: floor, count: 8, depth: position.y + 1 });
}

/** Al que llega, al que se va y al que se destraba los marcan unas brasas. No llevan la onda, que es hasta dónde llega un golpe. */
export function showEntryOrExit(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  {
    position,
    height,
  }: Extract<SimulationEvent, { type: 'playerArrived' | 'playerLeft' | 'playerRescued' }>,
): void {
  const from = { x: position.x, y: position.y - height };
  throwEmbers(scene, sprites, { from, count: 8, depth: position.y + 1 });
}

/** Saltan para todos lados y caen, cada una a su distancia. */
function throwEmbers(
  scene: Phaser.Scene,
  sprites: SpriteLibrary,
  { from, count, depth }: { from: Vector; count: number; depth: number },
): void {
  const frames = sprites.clip(EMBER).frames;
  for (let index = 0; index < count; index++) {
    const angle = ((index + Math.random() * 0.7) / count) * 2 * Math.PI;
    const reach = EMBER_FLIGHT.reach * Phaser.Math.FloatBetween(0.45, 1);
    const rise = EMBER_FLIGHT.rise * Phaser.Math.FloatBetween(0.4, 1);
    const image = scene.add.image(from.x, from.y, EMBER).setDepth(depth + 2);
    sprites.apply(image, EMBER);
    scene.tweens.addCounter({
      ...{ from: 0, to: 1, ease: 'Quad.easeOut' },
      duration: EMBER_FLIGHT.ms * Phaser.Math.FloatBetween(0.7, 1),
      onUpdate: (tween) => {
        const progress = tween.getValue() ?? 1;
        const arc = 4 * rise * progress * (1 - progress);
        image
          .setPosition(
            Math.round(from.x + Math.cos(angle) * reach * progress),
            Math.round(from.y + Math.sin(angle) * reach * 0.6 * progress - arc),
          )
          .setFrame(Math.min(frames - 1, Math.floor(progress * frames)));
      },
      onComplete: () => {
        image.destroy();
      },
    });
  }
}
