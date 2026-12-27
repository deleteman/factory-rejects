import type Phaser from 'phaser';
import type { Room } from '../../core/content/room-schema';
import type { SpriteLibrary } from '../sprites/sprite-library';

// Los personajes y las piezas se ordenan por su altura en la pantalla, que nunca es negativa.
const FLOOR_DEPTH = -1;

const piecesOf = ({ walls, covers, decorations }: Room) => [...walls, ...covers, ...decorations];

/** Los sprites que usa una sala, para cargarlos antes de mostrarla. */
export function roomSprites(room: Room): string[] {
  return [...new Set([...room.floor.sprites, ...piecesOf(room).map(({ sprite }) => sprite)])];
}

function addFloor(scene: Phaser.Scene, sprites: SpriteLibrary, { floor }: Room): void {
  floor.cells.forEach((cell, index) => {
    const sprite = cell === null ? undefined : floor.sprites[cell];
    if (sprite === undefined) return;
    const x = (index % floor.columns) * floor.cellWidth;
    // Como en Tiled, una baldosa más alta que la celda sobresale hacia arriba.
    const y = (Math.floor(index / floor.columns) + 1) * floor.cellHeight;
    const image = scene.add.image(x, y, sprite);
    sprites.apply(image, sprite);
    image.setOrigin(0, 1).setDepth(FLOOR_DEPTH);
  });
}

/** Dibuja la sala. */
export function addRoom(scene: Phaser.Scene, sprites: SpriteLibrary, room: Room): void {
  addFloor(scene, sprites, room);
  for (const { sprite, x, y } of piecesOf(room)) {
    const image = scene.add.image(x, y, sprite);
    sprites.apply(image, sprite);
    image.setOrigin(0.5, 1).setDepth(y);
  }
}
