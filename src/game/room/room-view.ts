import type Phaser from 'phaser';
import { ambience, surfaceTint, type Surface } from '../ambience/ambience';
import type { Room, RoomPiece } from '../../core/content/room-schema';
import {
  PLATFORM_SHADOW,
  PLATFORM_SPRITES,
  platformTiles,
  type PlatformTile,
} from './platform-tiles';
import { blinkCover, collapseCover, leaveRemains, type PieceImages } from './cover-view';
import { flash } from './flash';
import { hazardSprites } from './hazards-view';
import { addOutline } from './outline';
import { TORCH, TORCH_SPRITES, TorchLight } from './torch-light';
import { FLOOR_DEPTH, JOINT_DEPTH, pieceDepth, raisedDepth, SHADOW_DEPTH } from './room-depth';
import type { SpriteLibrary } from '../sprites/sprite-library';

// La luz viene de arriba a la izquierda.
const PLATFORM_SHADOW_OFFSET = { x: 10, y: 8 };
const FLOOR_JOINT = 'escenario/floor_joint';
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
      FLOOR_JOINT,
      ...TORCH_SPRITES,
      ...hazardSprites(room),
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
  #surfaces: { image: Phaser.GameObjects.Image; surface: Surface }[] = [];
  #torches: TorchLight[] = [];
  /** Con cuánta luz está pintada. */
  #light = ambience.light;

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  /** Reemplaza lo que se ve. Los sprites de `roomSprites` ya tienen que estar cargados. */
  show(room: Room, bodyRadius: number): void {
    this.#scene.tweens.killTweensOf(this.#images);
    for (const { blink } of this.#covers) blink?.remove();
    for (const image of this.#images) image.destroy();
    for (const torch of this.#torches) torch.destroy();
    this.#images = [];
    this.#surfaces = [];
    this.#torches = [];
    this.#addFloor(room);
    this.#addPlatforms(platformTiles(room), bodyRadius);
    for (const piece of room.walls) this.#tint(this.#addPiece(piece, bodyRadius).body, 'walls');
    for (const piece of room.decorations) {
      this.#tint(this.#addPiece(piece, bodyRadius).body, 'objects');
      if (piece.sprite === TORCH) {
        this.#torches.push(new TorchLight(this.#scene, this.#sprites, piece));
      }
    }
    this.#covers = room.covers.map((piece) => {
      const cover = this.#addPiece(piece, bodyRadius);
      // Un barril rojo es una advertencia: conserva su color.
      if (!piece.explosive) this.#tint(cover.body, 'objects');
      return cover;
    });
  }

  /** Mueve las llamas, y repinta la sala si cambió la luz. */
  update(seconds: number): void {
    for (const torch of this.#torches) torch.update(seconds);
    if (this.#light === ambience.light) return;
    this.#light = ambience.light;
    for (const { image, surface } of this.#surfaces) image.setTint(surfaceTint(ambience, surface));
  }

  hitCover(index: number): void {
    const cover = this.#covers[index];
    if (cover) flash(cover.body, this.#tintOf(cover.body));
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
      const image = this.#add(sprite, x, y).setOrigin(0, 1);
      this.#tint(image.setDepth(raisedDepth(area, bodyRadius)), 'platforms');
    }
  }

  #addFloor({ floor }: Room): void {
    floor.cells.forEach((cell, index) => {
      const sprite = cell === null ? undefined : floor.sprites[cell];
      if (sprite === undefined) return;
      const x = (index % floor.columns) * floor.cellWidth;
      // Como en Tiled, una baldosa más alta que la celda sobresale hacia arriba.
      const y = (Math.floor(index / floor.columns) + 1) * floor.cellHeight;
      this.#tint(this.#add(sprite, x, y).setOrigin(0, 1).setDepth(FLOOR_DEPTH), 'floor');
      this.#tint(this.#add(FLOOR_JOINT, x, y).setOrigin(0, 1).setDepth(JOINT_DEPTH), 'floor');
    });
  }

  #tint(image: Phaser.GameObjects.Image, surface: Surface): void {
    image.setTint(surfaceTint(ambience, surface));
    this.#surfaces.push({ image, surface });
  }

  #tintOf(image: Phaser.GameObjects.Image): number | undefined {
    const found = this.#surfaces.find((other) => other.image === image);
    return found && surfaceTint(ambience, found.surface);
  }

  #add(sprite: string, x: number, y: number): Phaser.GameObjects.Image {
    const image = this.#scene.add.image(x, y, sprite);
    this.#sprites.apply(image, sprite);
    this.#images.push(image);
    return image;
  }
}
