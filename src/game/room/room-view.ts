import type Phaser from 'phaser';
import type { Room } from '../../core/content/room-schema';
import { pieceDepth, raisedDepth } from './room-depth';
import type { SpriteLibrary } from '../sprites/sprite-library';

// Los personajes y las piezas se ordenan por su altura en la pantalla, que nunca es negativa.
const FLOOR_DEPTH = -1;
const PLATFORM_FRONT = 'escenario/platform_front';

const piecesOf = ({ walls, covers, decorations }: Room) => [...walls, ...covers, ...decorations];

/** Los sprites que usa una sala, para cargarlos antes de mostrarla. */
export function roomSprites(room: Room): string[] {
  return [
    ...new Set([
      ...room.floor.sprites,
      PLATFORM_FRONT,
      ...piecesOf(room).map(({ sprite }) => sprite),
    ]),
  ];
}

/** Dibuja la sala. Se puede cambiar por otra en medio de la partida. */
export class RoomView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  #images: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  /** Reemplaza lo que se ve. Los sprites de `roomSprites` ya tienen que estar cargados. */
  show(room: Room, bodyRadius: number): void {
    for (const image of this.#images) image.destroy();
    this.#images = [];
    this.#addCells(room, room.floor.cells, () => FLOOR_DEPTH);
    this.#addPlatforms(room, bodyRadius);
    for (const piece of piecesOf(room)) {
      const { sprite, x, y, base = 0 } = piece;
      this.#add(sprite, x, y - base)
        .setOrigin(0.5, 1)
        .setDepth(pieceDepth(piece, bodyRadius));
    }
  }

  #addPlatforms(room: Room, bodyRadius: number): void {
    const { cells, areas, height } = room.platforms;
    const { cellWidth } = room.floor;
    this.#addCells(room, cells, (x, bottom) => {
      // La celda ocupa el piso de una fila más abajo de donde se ve.
      const area = areas.find(
        ({ x: left, y: top, width, height: depth }) =>
          x >= left && x < left + width && bottom >= top && bottom < top + depth,
      );
      return area ? raisedDepth(area, bodyRadius) : FLOOR_DEPTH;
    });
    for (const area of areas) {
      for (let x = area.x; x < area.x + area.width; x += cellWidth) {
        this.#add(PLATFORM_FRONT, x, area.y + area.height - height)
          .setOrigin(0, 0)
          .setDepth(raisedDepth(area, bodyRadius));
      }
    }
  }

  /** `depthAt` recibe el borde izquierdo y el de abajo de cada celda. */
  #addCells(
    { floor }: Room,
    cells: Room['floor']['cells'],
    depthAt: (x: number, bottom: number) => number,
  ): void {
    cells.forEach((cell, index) => {
      const sprite = cell === null ? undefined : floor.sprites[cell];
      if (sprite === undefined) return;
      const x = (index % floor.columns) * floor.cellWidth;
      // Como en Tiled, una baldosa más alta que la celda sobresale hacia arriba.
      const bottom = (Math.floor(index / floor.columns) + 1) * floor.cellHeight;
      this.#add(sprite, x, bottom).setOrigin(0, 1).setDepth(depthAt(x, bottom));
    });
  }

  #add(sprite: string, x: number, y: number): Phaser.GameObjects.Image {
    const image = this.#scene.add.image(x, y, sprite);
    this.#sprites.apply(image, sprite);
    this.#images.push(image);
    return image;
  }
}
