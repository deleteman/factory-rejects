import type Phaser from 'phaser';
import type { SimulationEvent } from '../../core/simulation/events';
import { addOutline } from './outline';

type EnemyKilled = Extract<SimulationEvent, { type: 'enemyKilled' }>;

const SKULL = 'escenario/hw_skull';
const BONES = ['escenario/hw_bone_A', 'escenario/hw_bone_B', 'escenario/hw_bone_A'];
export const BONE_SPRITES: readonly string[] = [...new Set([SKULL, ...BONES])];

/** Cómo sale cada pedazo: hacia dónde, hasta qué altura y cuánto queda girado. */
const PIECES = [
  { sprite: SKULL, x: 3, y: 4, rise: 26, rest: -12, scale: 0.6 },
  ...BONES.map((sprite, index) => ({
    sprite,
    x: [-17, 16, -6][index] ?? 0,
    y: [2, -4, 9][index] ?? 0,
    rise: [16, 20, 12][index] ?? 0,
    rest: [28, -50, 75][index] ?? 0,
    scale: 0.8,
  })),
];
/** Al morir aplastado los huesos salen rasantes y más lejos. */
const CRUSHED = { reach: 1.6, rise: 0.3 };
const BODY_CENTER = 10;
const FLIGHT_MS = 320;
const REST_MS = 900;
const FADE_MS = 250;
// Debajo de los personajes y encima del piso: quedan tirados, no estorban la vista.
const FLOOR_DEPTH = -0.4;

/** Un enemigo se desarma: los huesos saltan, quedan un momento en el piso y desaparecen. */
export function scatterBones(scene: Phaser.Scene, { enemy, position, height, cause }: EnemyKilled) {
  const { reach, rise } = cause === 'crushed' ? CRUSHED : { reach: 1, rise: 1 };
  // Uno para cada lado, para que un montón no se vea calcado.
  const side = enemy % 2 === 0 ? 1 : -1;
  for (const piece of PIECES) {
    const image = scene.add.image(position.x, position.y, piece.sprite).setScale(piece.scale);
    const outline = addOutline(image).map((copy) => copy.setScale(piece.scale));
    const offsets = outline.map((copy) => ({ x: copy.x - image.x, y: copy.y - image.y }));
    const land = { x: piece.x * reach * side, y: piece.y * reach };
    const onPlatform = height > 0;
    const place = (progress: number) => {
      const start = height + (cause === 'crushed' ? 0 : BODY_CENTER) * (1 - progress);
      const arc = 4 * piece.rise * rise * progress * (1 - progress);
      const x = position.x + land.x * progress;
      const ground = position.y + land.y * progress;
      const depth = progress < 1 || onPlatform ? ground : FLOOR_DEPTH;
      image
        .setPosition(Math.round(x), Math.round(ground - start - arc))
        .setAngle(side * (piece.rest + 360 * (1 - progress)))
        .setDepth(depth);
      outline.forEach((copy, index) => {
        const { x: dx, y: dy } = offsets[index] ?? { x: 0, y: 0 };
        copy
          .setPosition(image.x + dx, image.y + dy)
          .setAngle(image.angle)
          .setDepth(depth - 0.01);
      });
    };
    place(0);
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: FLIGHT_MS,
      onUpdate: (tween) => {
        place(tween.getValue() ?? 1);
      },
      onComplete: () => {
        place(1);
      },
    });
    scene.tweens.add({
      targets: [image, ...outline],
      alpha: 0,
      delay: FLIGHT_MS + REST_MS,
      duration: FADE_MS,
      onComplete: () => {
        for (const shown of [image, ...outline]) shown.destroy();
      },
    });
  }
}
