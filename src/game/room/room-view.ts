import type Phaser from 'phaser';
import type { Room, RoomPiece } from '../../core/content/room-schema';
import {
  PLATFORM_SHADOW,
  PLATFORM_SPRITES,
  platformTiles,
  type PlatformTile,
} from './platform-tiles';
import { blinkCover, collapseCover, leaveRemains, type PieceImages } from './cover-view';
import { flash } from './flash';
import { addOutline } from './outline';
import { pieceDepth, raisedDepth } from './room-depth';
import type { SpriteLibrary } from '../sprites/sprite-library';

// Los personajes y las piezas se ordenan por su altura en la pantalla, que nunca es negativa.
const FLOOR_DEPTH = -1;
// Encima del piso, y debajo de la sombra de los personajes.
const SHADOW_DEPTH = -0.9;
// La luz viene de arriba a la izquierda.
const PLATFORM_SHADOW_OFFSET = { x: 10, y: 8 };
const ROUND_SHADOW = 'efectos/sombra_redonda';
const PIECE_SHADOW_OFFSET = { x: 5, y: 3 };

const piecesOf = ({ walls, covers, decorations }: Room) => [...walls, ...covers, ...decorations];

/** Los sprites que usa una sala, para cargarlos antes de mostrarla. */
export function roomSprites(room: Room): string[] {
  return [
    ...new Set([
      ...room.floor.sprites,
      ...PLATFORM_SPRITES,
      ROUND_SHADOW,
      ...piecesOf(room).map(({ sprite }) => sprite),
    ]),
  ];
}

/** Dibuja la sala. Se puede cambiar por otra en medio de la partida. */
export class RoomView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  #images: Phaser.GameObjects.Image[] = [];
  /** En el mismo orden que las coberturas de la sala. */
  #covers: PieceImages[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  /** Reemplaza lo que se ve. Los sprites de `roomSprites` ya tienen que estar cargados. */
  show(room: Room, bodyRadius: number): void {
    this.#scene.tweens.killTweensOf(this.#images);
    for (const { blink } of this.#covers) blink?.remove();
    for (const image of this.#images) image.destroy();
    this.#images = [];
    this.#addFloor(room);
    this.#addPlatforms(platformTiles(room), bodyRadius);
    for (const piece of [...room.walls, ...room.decorations]) this.#addPiece(piece, bodyRadius);
    this.#covers = room.covers.map((piece) => this.#addPiece(piece, bodyRadius));
  }

  hitCover(index: number): void {
    const cover = this.#covers[index];
    if (cover) flash(cover.body);
  }

  breakCover(index: number): void {
    const cover = this.#covers[index];
    if (!cover) return;
    if (cover.blink) leaveRemains(cover, this.#sprites);
    else collapseCover(cover);
  }

  /** Un barril rojo por explotar: titila hasta que se rompe. */
  lightCover(index: number): void {
    const cover = this.#covers[index];
    if (cover) blinkCover(cover, this.#sprites);
  }

  #addPiece(piece: RoomPiece, bodyRadius: number): PieceImages {
    const { sprite, x, y, base = 0, footprint, round } = piece;
    const image = this.#add(sprite, x, y - base)
      .setOrigin(0.5, 1)
      .setDepth(pieceDepth(piece, bodyRadius));
    const outline = addOutline(image);
    this.#images.push(...outline);
    if (!footprint) return { body: image, outline, shadow: undefined };
    // Las dos sombras son de un solo color, así que se pueden llevar al tamaño de la pieza.
    const shadow = this.#add(
      round ? ROUND_SHADOW : PLATFORM_SHADOW,
      footprint.x + PIECE_SHADOW_OFFSET.x,
      footprint.y + PIECE_SHADOW_OFFSET.y,
    )
      .setOrigin(0, 0)
      .setDisplaySize(footprint.width, footprint.height)
      .setDepth(SHADOW_DEPTH);
    return { body: image, outline, shadow };
  }

  #addPlatforms(tiles: readonly PlatformTile[], bodyRadius: number): void {
    // Una sombra por celda, y no por pieza: si se encimaran, se verían manchas.
    const cells = new Map(tiles.map((tile) => [`${tile.x},${tile.y}`, tile]));
    for (const { x, y } of cells.values()) {
      this.#add(PLATFORM_SHADOW, x + PLATFORM_SHADOW_OFFSET.x, y + PLATFORM_SHADOW_OFFSET.y)
        .setOrigin(0, 1)
        .setDepth(SHADOW_DEPTH);
    }
    for (const { sprite, x, y, area } of tiles) {
      this.#add(sprite, x, y).setOrigin(0, 1).setDepth(raisedDepth(area, bodyRadius));
    }
  }

  #addFloor({ floor }: Room): void {
    floor.cells.forEach((cell, index) => {
      const sprite = cell === null ? undefined : floor.sprites[cell];
      if (sprite === undefined) return;
      const x = (index % floor.columns) * floor.cellWidth;
      // Como en Tiled, una baldosa más alta que la celda sobresale hacia arriba.
      const y = (Math.floor(index / floor.columns) + 1) * floor.cellHeight;
      this.#add(sprite, x, y).setOrigin(0, 1).setDepth(FLOOR_DEPTH);
    });
  }

  #add(sprite: string, x: number, y: number): Phaser.GameObjects.Image {
    const image = this.#scene.add.image(x, y, sprite);
    this.#sprites.apply(image, sprite);
    this.#images.push(image);
    return image;
  }
}
