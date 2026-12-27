import { roomSchema, type Room, type RoomPiece } from '../../src/core/content/room-schema.ts';
import { spanishErrors } from '../../src/core/content/spanish-errors.ts';
import {
  mapSchema,
  tilesetSchema,
  type TiledLayer,
  type TiledMap,
  type TiledObject,
  type TiledShape,
} from './tiled-schema.ts';

// Los tres bits altos de un número de pieza dicen si está espejada o girada.
const FLIP_START = 0x20000000;
const PLAYERS = 4;

interface Tile {
  sprite: string;
  type: string;
  width: number;
  height: number;
  anchoredAtBottom: boolean;
  /** Las formas de colisión, medidas desde la esquina de arriba a la izquierda de la imagen. */
  shapes: TiledShape[];
}

function spriteName(image: string): string {
  const name = /sprites\/(?:generados|editados)\/(.+)\.png$/.exec(image)?.[1];
  if (name === undefined) throw new Error(`la imagen ${image} no está en sprites/`);
  return name;
}

/** Convierte un mapa de Tiled. Junta los errores para poder arreglarlos de una vez. */
class RoomConverter {
  readonly errors: string[] = [];
  readonly #map: TiledMap;
  readonly #tiles = new Map<number, Tile>();

  constructor(map: TiledMap, tilesets: Readonly<Record<string, unknown>>) {
    this.#map = map;
    for (const { firstgid, source } of map.tilesets) {
      const tileset = tilesetSchema.parse(tilesets[source], { error: spanishErrors });
      for (const tile of tileset.tiles) {
        this.#tiles.set(firstgid + tile.id, {
          sprite: spriteName(tile.image),
          type: tile.type,
          width: tile.imagewidth,
          height: tile.imageheight,
          anchoredAtBottom: tileset.objectalignment === 'bottom',
          shapes: tile.objectgroup?.objects ?? [],
        });
      }
    }
  }

  convert(): unknown {
    const known = new Set(['piso', 'paredes', 'coberturas', 'decorado', 'apariciones']);
    for (const { name, offsetx = 0, offsety = 0 } of this.#map.layers) {
      if (!known.has(name)) this.errors.push(`capa ${name}: el juego no la conoce`);
      if (offsetx !== 0 || offsety !== 0) this.errors.push(`capa ${name}: está corrida`);
    }
    const { width, height, tilewidth, tileheight } = this.#map;
    return {
      width: width * tilewidth,
      height: height * tileheight,
      floor: this.#floor(),
      walls: this.#pieces('paredes', 'Pared'),
      covers: this.#pieces('coberturas', 'Cobertura'),
      decorations: this.#pieces('decorado', 'Decorado'),
      playerSpawns: this.#playerSpawns(),
    };
  }

  #layer(name: string): TiledLayer | undefined {
    return this.#map.layers.find((layer) => layer.name === name);
  }

  #objects(name: string): TiledObject[] {
    const layer = this.#layer(name);
    if (!layer) return [];
    if (layer.type === 'objectgroup') return layer.objects;
    this.errors.push(`capa ${name}: tiene que ser una capa de objetos`);
    return [];
  }

  #floor() {
    const layer = this.#layer('piso');
    const { width: columns, tilewidth: cellWidth, tileheight: cellHeight } = this.#map;
    const sprites: string[] = [];
    let cells: (number | null)[] = [];
    if (layer?.type === 'tilelayer') {
      cells = layer.data.map((gid, index) => this.#floorCell(gid, index, sprites));
    } else this.errors.push('capa piso: falta, o no es una capa de patrones');
    return { cellWidth, cellHeight, columns, sprites, cells };
  }

  #floorCell(gid: number, index: number, sprites: string[]): number | null {
    if (gid === 0) return null;
    const tile = this.#tiles.get(gid);
    if (!tile) {
      const { width } = this.#map;
      const place = `columna ${index % width}, fila ${Math.floor(index / width)}`;
      this.errors.push(`capa piso → ${place}: la baldosa no existe, o está espejada`);
      return null;
    }
    if (!sprites.includes(tile.sprite)) sprites.push(tile.sprite);
    return sprites.indexOf(tile.sprite);
  }

  #pieces(layer: string, type: string): RoomPiece[] {
    return this.#objects(layer).flatMap((object) => {
      const tile = object.gid === undefined ? undefined : this.#tiles.get(object.gid);
      const problem = pieceProblem(object, tile, type);
      if (problem !== null) this.errors.push(`capa ${layer} → objeto ${object.id}: ${problem}`);
      return tile ? [pieceAt(object, tile)] : [];
    });
  }

  #playerSpawns(): { x: number; y: number }[] {
    const objects = this.#objects('apariciones');
    for (const { id, type, point } of objects) {
      if (type !== 'Jugador' || !point) {
        this.errors.push(`capa apariciones → objeto ${id}: tiene que ser un punto de tipo Jugador`);
      }
    }
    if (objects.filter(({ type }) => type === 'Jugador').length !== PLAYERS) {
      this.errors.push(`capa apariciones: hacen falta ${PLAYERS} puntos de tipo Jugador`);
    }
    return objects.toSorted((a, b) => a.id - b.id).map(({ x, y }) => ({ x, y }));
  }
}

/** Lo que Tiled permite y el juego no dibuja igual. `null` si la pieza está bien. */
function pieceProblem(object: TiledObject, tile: Tile | undefined, type: string): string | null {
  if (object.gid !== undefined && object.gid >= FLIP_START) return 'está espejado';
  if (!tile) return 'no es una pieza';
  if (tile.type !== type) return `es de tipo ${tile.type}, y esta capa lleva ${type}`;
  if (object.rotation !== 0) return 'está girado';
  if (object.width !== tile.width || object.height !== tile.height) return 'cambió de tamaño';
  if (!tile.anchoredAtBottom) return 'sus piezas no están alineadas abajo';
  return shapeProblem(tile);
}

/** El piso que ocupa la pieza se dibuja una vez, en el editor de colisiones de su archivo. */
function shapeProblem({ sprite, type, shapes }: Tile): string | null {
  const [shape, ...others] = shapes;
  if (!shape) {
    return type === 'Decorado' ? null : `a la pieza ${sprite} le falta la forma de colisión`;
  }
  const { ellipse, polygon, polyline, capsule, width, height, rotation } = shape;
  const otherForm = [ellipse, polygon, polyline, capsule].some((form) => form !== undefined);
  if (others.length > 0 || otherForm || rotation !== 0 || width <= 0 || height <= 0) {
    return `la colisión de la pieza ${sprite} tiene que ser un solo rectángulo, sin girar`;
  }
  return null;
}

function pieceAt({ x, y }: TiledObject, { sprite, width, height, shapes }: Tile): RoomPiece {
  const [shape] = shapes;
  if (!shape) return { sprite, x, y };
  const footprint = {
    x: x - width / 2 + shape.x,
    y: y - height + shape.y,
    width: shape.width,
    height: shape.height,
  };
  return { sprite, x, y, footprint };
}

/**
 * Pasa un mapa de Tiled al formato de sala del juego.
 * `tilesets` son los archivos de piezas, por la ruta con que los nombra el mapa.
 */
export function convertRoom(data: unknown, tilesets: Readonly<Record<string, unknown>>): Room {
  const map = mapSchema.safeParse(data, { error: spanishErrors });
  if (!map.success) {
    throw new Error(map.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'));
  }
  const converter = new RoomConverter(map.data, tilesets);
  const room = converter.convert();
  if (converter.errors.length > 0) throw new Error(converter.errors.join('\n'));
  return roomSchema.parse(room, { error: spanishErrors });
}
