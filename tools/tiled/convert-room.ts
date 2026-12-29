import {
  roomSchema,
  type Room,
  type RoomHazard,
  type RoomPiece,
} from '../../src/core/content/room-schema.ts';
import { spanishErrors } from '../../src/core/content/spanish-errors.ts';
import type { Rect } from '../../src/core/collision/collision.ts';
import { platformAreas } from './platform-areas.ts';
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
/** Cómo se llama en Tiled cada peligro. */
const HAZARDS: Readonly<Record<string, RoomHazard['type']>> = { Cinta: 'belt', Prensa: 'press' };
const HAZARD_LAYER = 'peligros';

type TileLayer = Extract<TiledLayer, { type: 'tilelayer' }>;

interface Point {
  x: number;
  y: number;
}

interface Tile {
  sprite: string;
  type: string;
  /** Lo que mide un cuadro, si la imagen trae varios. */
  width: number;
  height: number;
  anchoredAtBottom: boolean;
  /** Las formas de colisión, medidas desde la esquina de arriba a la izquierda de la imagen. */
  shapes: TiledShape[];
  /** A qué altura queda quien se le sube. En cero, no se puede. */
  top: unknown;
  /** A qué altura del piso cuelga su borde de abajo, como una antorcha en la pared. */
  hang: unknown;
  round: boolean;
  explosive: boolean;
}

function spriteName(image: string): string {
  const name = /sprites\/(?:generados|editados)\/(.+)\.png$/.exec(image)?.[1];
  if (name === undefined) throw new Error(`la imagen ${image} no está en sprites/`);
  return name;
}

interface WithProperties {
  properties: { name: string; value: unknown }[];
}

function valueOf({ properties }: WithProperties, wanted: string): unknown {
  return properties.find(({ name }) => name === wanted)?.value;
}

function isMarked(tile: WithProperties, name: string): boolean {
  return valueOf(tile, name) === true;
}

/** Convierte un mapa de Tiled. Junta los errores para poder arreglarlos de una vez. */
class RoomConverter {
  readonly errors: string[] = [];
  readonly #map: TiledMap;
  readonly #tiles = new Map<number, Tile>();
  #platforms: Room['platforms'] = { height: 1, cells: [], areas: [] };

  constructor(map: TiledMap, tilesets: Readonly<Record<string, unknown>>) {
    this.#map = map;
    for (const { firstgid, source } of map.tilesets) {
      const tileset = tilesetSchema.parse(tilesets[source], { error: spanishErrors });
      for (const tile of tileset.tiles) {
        this.#tiles.set(firstgid + tile.id, {
          sprite: spriteName(tile.image),
          type: tile.type,
          width: tile.width ?? tile.imagewidth,
          height: tile.height ?? tile.imageheight,
          anchoredAtBottom: tileset.objectalignment === 'bottom',
          shapes: tile.objectgroup?.objects ?? [],
          round: isMarked(tile, 'redonda'),
          explosive: isMarked(tile, 'explosiva'),
          top: valueOf(tile, 'altura') ?? 0,
          hang: valueOf(tile, 'cuelga') ?? 0,
        });
      }
    }
  }

  convert(): unknown {
    const known = new Set([
      'piso',
      'altura',
      'paredes',
      'coberturas',
      'decorado',
      'apariciones',
      HAZARD_LAYER,
    ]);
    for (const { name, offsetx = 0, offsety = 0 } of this.#map.layers) {
      if (!known.has(name)) this.errors.push(`capa ${name}: el juego no la conoce`);
      if (offsetx !== 0 || offsety !== 0) this.errors.push(`capa ${name}: está corrida`);
    }
    const { width, height, tilewidth, tileheight } = this.#map;
    const floor = this.#floor();
    // Las piezas y las apariciones miran dónde hay plataformas.
    this.#platforms = this.#convertPlatforms(floor.sprites);
    const walls = this.#pieces('paredes', 'Pared');
    const covers = this.#pieces('coberturas', 'Cobertura');
    const decorations = this.#pieces('decorado', 'Decorado');
    return {
      width: width * tilewidth,
      height: height * tileheight,
      floor,
      platforms: this.#platforms,
      ...{ walls, covers, decorations },
      hazards: this.#hazards([...walls, ...covers, ...decorations]),
      ...this.#spawns(),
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
      cells = this.#cells(layer, sprites);
    } else this.errors.push('capa piso: falta, o no es una capa de patrones');
    return { cellWidth, cellHeight, columns, sprites, cells };
  }

  #convertPlatforms(sprites: string[]): Room['platforms'] {
    const layer = this.#layer('altura');
    const { width: columns, height: rows, tilewidth: cellWidth, tileheight: height } = this.#map;
    if (!layer) return { height, cells: [], areas: [] };
    if (layer.type !== 'tilelayer') {
      this.errors.push('capa altura: no es una capa de patrones');
      return { height, cells: [], areas: [] };
    }
    const cells = this.#cells(layer, sprites);
    if (cells.slice((rows - 1) * columns).some((cell) => cell !== null)) {
      this.errors.push('capa altura: en la última fila no entra el frente de la plataforma');
    }
    return {
      height,
      cells,
      areas: platformAreas(cells, { columns, cellWidth, cellHeight: height }),
    };
  }

  /** Si en ese punto de la pantalla se ve la parte de arriba de una plataforma. */
  #isRaised({ x, y }: Point): boolean {
    const { width, tilewidth, tileheight } = this.#map;
    // Lo que apoya justo en la línea entre dos filas está en la de arriba.
    const row = Math.ceil(y / tileheight) - 1;
    const cell = this.#platforms.cells[row * width + Math.floor(x / tilewidth)];
    return cell !== undefined && cell !== null;
  }

  #cells({ name, data }: TileLayer, sprites: string[]): (number | null)[] {
    return data.map((gid, index) =>
      this.#cell(gid, `capa ${name} → ${this.#place(index)}`, sprites),
    );
  }

  #place(index: number): string {
    const { width } = this.#map;
    return `columna ${index % width}, fila ${Math.floor(index / width)}`;
  }

  #cell(gid: number, place: string, sprites: string[]): number | null {
    if (gid === 0) return null;
    const tile = this.#tiles.get(gid);
    if (!tile) {
      this.errors.push(`${place}: la baldosa no existe, o está espejada`);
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
      if (!tile) return [];
      const piece = pieceAt(object, tile);
      if (piece.footprint) {
        const solid = piece.footprint;
        const buried = this.#platforms.areas.some((area) => rectsOverlap(area, solid));
        if (buried || this.#isRaised(piece)) {
          this.errors.push(`capa ${layer} → objeto ${object.id}: ocupa el lugar de una plataforma`);
        }
        return [piece];
      }
      // Lo que cuelga ya trae su altura.
      if (piece.base !== undefined || !this.#isRaised(piece)) return [piece];
      const { height } = this.#platforms;
      return [{ ...piece, y: piece.y + height, base: height }];
    });
  }

  /** Van en el piso libre: a nada de lo que ocupa lugar lo mueven ni lo aplastan. */
  #hazards(pieces: readonly RoomPiece[]): RoomHazard[] {
    const solids = [
      ...this.#platforms.areas,
      ...pieces.flatMap(({ footprint }) => (footprint ? [footprint] : [])),
    ];
    return this.#objects(HAZARD_LAYER).flatMap((object) => {
      const tile = object.gid === undefined ? undefined : this.#tiles.get(object.gid);
      const type = HAZARDS[tile?.type ?? ''];
      const place = `capa ${HAZARD_LAYER} → objeto ${object.id}`;
      const problem = pieceProblem(object, tile, type ? (tile?.type ?? '') : 'Cinta o Prensa');
      if (problem !== null) this.errors.push(`${place}: ${problem}`);
      const area = tile && pieceAt(object, tile).footprint;
      if (!type || !area) return [];
      if (solids.some((solid) => rectsOverlap(solid, area))) {
        this.errors.push(`${place}: se encima con algo que ocupa lugar`);
      }
      return [{ type, area }];
    });
  }

  #spawns(): { playerSpawns: Point[]; enemySpawns: Point[] } {
    const objects = this.#objects('apariciones');
    for (const object of objects) {
      const { id, type, point } = object;
      if (this.#isRaised(object)) {
        this.errors.push(`capa apariciones → objeto ${id}: está sobre una plataforma`);
      }
      if ((type !== 'Jugador' && type !== 'Enemigos') || !point) {
        this.errors.push(
          `capa apariciones → objeto ${id}: tiene que ser un punto de tipo Jugador o Enemigos`,
        );
      }
    }
    const pointsOf = (wanted: string): Point[] =>
      objects
        .filter(({ type }) => type === wanted)
        .toSorted((a, b) => a.id - b.id)
        .map(({ x, y }) => ({ x, y }));
    const [playerSpawns, enemySpawns] = [pointsOf('Jugador'), pointsOf('Enemigos')];
    if (playerSpawns.length !== PLAYERS) {
      this.errors.push(`capa apariciones: hacen falta ${PLAYERS} puntos de tipo Jugador`);
    }
    if (enemySpawns.length === 0) {
      this.errors.push('capa apariciones: hace falta por lo menos un punto de tipo Enemigos');
    }
    return { playerSpawns, enemySpawns };
  }
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  const apart =
    a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
  return !apart;
}

/** Lo que Tiled permite y el juego no dibuja igual. `null` si la pieza está bien. */
function pieceProblem(object: TiledObject, tile: Tile | undefined, type: string): string | null {
  if (object.gid !== undefined && object.gid >= FLIP_START) return 'está espejado';
  if (!tile) return 'no es una pieza';
  if (tile.type !== type) return `es de tipo ${tile.type}, y esta capa lleva ${type}`;
  if (object.rotation !== 0) return 'está girado';
  if (object.width !== tile.width || object.height !== tile.height) return 'cambió de tamaño';
  if (!tile.anchoredAtBottom) return 'sus piezas no están alineadas abajo';
  if (tile.explosive && type !== 'Cobertura') return 'solo una cobertura puede ser explosiva';
  return hangingProblem(tile) ?? shapeProblem(tile);
}

function hangingProblem({ sprite, type, hang, shapes }: Tile): string | null {
  if (hang === 0) return null;
  if (typeof hang !== 'number' || hang < 0) {
    return `la propiedad cuelga de ${sprite} tiene que ser un número, o cero si no cuelga`;
  }
  if (type === 'Decorado' && shapes.length === 0) return null;
  return `la pieza ${sprite} cuelga: tiene que ser un decorado sin forma de colisión`;
}

/** El piso que ocupa la pieza se dibuja una vez, en el editor de colisiones de su archivo. */
function shapeProblem({ sprite, type, shapes, top }: Tile): string | null {
  if (typeof top !== 'number' || top < 0) {
    return `la altura de la pieza ${sprite} tiene que ser un número, o cero si no se puede subir`;
  }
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

function pieceAt(
  { x, y }: TiledObject,
  { sprite, width, height, shapes, top, hang, round, explosive }: Tile,
): RoomPiece {
  // Se ve donde está en Tiled, pero se ordena con lo que está al pie de la pared.
  if (typeof hang === 'number' && hang > 0) return { sprite, x, y: y + hang, base: hang };
  const [shape] = shapes;
  if (!shape) return { sprite, x, y };
  const footprint = {
    x: x - width / 2 + shape.x,
    y: y - height + shape.y,
    width: shape.width,
    height: shape.height,
  };
  return {
    ...{ sprite, x, y, footprint },
    ...(typeof top === 'number' && top > 0 && { top }),
    ...(round && { round }),
    ...(explosive && { explosive }),
  };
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
