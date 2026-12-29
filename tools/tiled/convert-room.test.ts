import { describe, expect, it } from 'vitest';
import { convertRoom } from './convert-room';

const FLOOR = '../../sprites/generados/escenario/floor.png';
const shape = (width: number, changes = {}) => ({
  objectgroup: { objects: [{ x: 1, y: 20, width, height: 14, rotation: 0, ...changes }] },
});
const tilesets = {
  'piezas/piso.tsj': { tiles: [{ id: 0, image: FLOOR, imagewidth: 32, imageheight: 24 }] },
  'piezas/objetos.tsj': {
    objectalignment: 'bottom',
    tiles: [
      { id: 0, type: 'Pared', image: '../wall.png', imagewidth: 64, imageheight: 56 },
      { id: 1, type: 'Decorado', image: '../bone.png', imagewidth: 16, imageheight: 6 },
      { id: 2, type: 'Cobertura', image: '../keg.png', imagewidth: 26, imageheight: 34 },
      {
        id: 3,
        type: 'Cobertura',
        image: '../box.png',
        imagewidth: 26,
        imageheight: 34,
        ...shape(24),
        properties: [
          { name: 'altura', type: 'float', value: 18 },
          { name: 'redonda', type: 'bool', value: true },
        ],
      },
      {
        id: 4,
        type: 'Cobertura',
        image: '../barrel.png',
        imagewidth: 26,
        imageheight: 34,
        ...shape(24, { ellipse: true }),
      },
      {
        id: 5,
        type: 'Cobertura',
        image: '../barrel_red.png',
        // Una tira de tres cuadros: en Tiled se ve el primero.
        ...{ imagewidth: 78, imageheight: 34, width: 26, height: 34 },
        ...shape(24),
        properties: [{ name: 'explosiva', type: 'bool', value: true }],
      },
      {
        ...{ id: 6, type: 'Decorado', image: '../red_bone.png', imagewidth: 16, imageheight: 6 },
        properties: [{ name: 'explosiva', type: 'bool', value: true }],
      },
      {
        ...{ id: 7, type: 'Decorado', image: '../torch.png', imagewidth: 14, imageheight: 21 },
        properties: [{ name: 'cuelga', type: 'int', value: 14 }],
      },
      {
        ...{ id: 8, type: 'Cobertura', image: '../lamp.png', imagewidth: 26, imageheight: 34 },
        ...shape(24),
        properties: [{ name: 'cuelga', type: 'int', value: 14 }],
      },
      {
        ...{ id: 9, type: 'Cinta', image: '../belt.png', imagewidth: 26, imageheight: 34 },
        ...shape(24),
      },
      {
        ...{ id: 10, type: 'Prensa', image: '../plate.png', imagewidth: 26, imageheight: 34 },
        ...shape(24),
      },
    ],
  },
};
// Tiled guarda la ruta relativa al archivo de piezas.
for (const tile of tilesets['piezas/objetos.tsj'].tiles) {
  tile.image = tile.image.replace('..', '../../../sprites/generados/escenario');
}

const box = { id: 7, gid: 13, x: 40, y: 30, width: 26, height: 34, rotation: 0, type: '' };
const enemies = { id: 5, type: 'Enemigos', point: true, x: 12, y: 7 };
const spawns = [
  enemies,
  ...[1, 2, 3, 4].map((id) => ({ id, type: 'Jugador', point: true, x: id * 10, y: 5 })),
];

interface MapChanges {
  covers?: object[];
  players?: object[];
  extra?: object[];
}

function mapWith({ covers = [box], players = spawns, extra = [] }: MapChanges = {}) {
  return {
    orientation: 'orthogonal',
    infinite: false,
    width: 2,
    height: 2,
    tilewidth: 32,
    tileheight: 24,
    tilesets: [
      { firstgid: 1, source: 'piezas/piso.tsj' },
      { firstgid: 10, source: 'piezas/objetos.tsj' },
    ],
    layers: [
      { name: 'piso', type: 'tilelayer', data: [1, 1, 0, 1] },
      { name: 'coberturas', type: 'objectgroup', objects: covers },
      { name: 'apariciones', type: 'objectgroup', objects: players },
      ...extra,
    ],
  };
}

describe('una sala de Tiled', () => {
  it('se convierte al formato del juego', () => {
    const bone = { ...box, gid: 11, x: 9, y: 9, width: 16, height: 6 };
    const decorations = { name: 'decorado', type: 'objectgroup', objects: [bone] };
    expect(convertRoom(mapWith({ extra: [decorations] }), tilesets)).toEqual({
      width: 64,
      height: 48,
      floor: {
        cellWidth: 32,
        cellHeight: 24,
        columns: 2,
        sprites: ['escenario/floor'],
        cells: [0, 0, null, 0],
      },
      platforms: { height: 24, cells: [], areas: [] },
      walls: [],
      covers: [
        {
          sprite: 'escenario/box',
          x: 40,
          y: 30,
          // La imagen mide 26 × 34 y apoya en (40, 30): su esquina está en (27, -4).
          footprint: { x: 28, y: 16, width: 24, height: 14 },
          top: 18,
          round: true,
        },
      ],
      decorations: [{ sprite: 'escenario/bone', x: 9, y: 9 }],
      hazards: [],
      playerSpawns: [
        { x: 10, y: 5 },
        { x: 20, y: 5 },
        { x: 30, y: 5 },
        { x: 40, y: 5 },
      ],
      enemySpawns: [{ x: 12, y: 7 }],
    });
  });
});

it('un barril rojo es una cobertura explosiva, del tamaño de un cuadro', () => {
  const { covers } = convertRoom(mapWith({ covers: [{ ...box, gid: 15 }] }), tilesets);
  expect(covers).toEqual([
    {
      ...{ sprite: 'escenario/barrel_red', x: 40, y: 30, explosive: true },
      footprint: { x: 28, y: 16, width: 24, height: 14 },
    },
  ]);
});

it('un decorado no puede ser explosivo', () => {
  const objects = [{ ...box, gid: 16, width: 16, height: 6 }];
  const extra = [{ name: 'decorado', type: 'objectgroup', objects }];
  expect(() => convertRoom(mapWith({ extra }), tilesets)).toThrow('solo una cobertura');
});

it('una antorcha cuelga de la pared: se ve en su lugar, y apoya en el piso de abajo', () => {
  const objects = [{ ...box, gid: 17, x: 20, y: 10, width: 14, height: 21 }];
  const extra = [{ name: 'decorado', type: 'objectgroup', objects }];
  const { decorations } = convertRoom(mapWith({ extra }), tilesets);
  expect(decorations).toEqual([{ sprite: 'escenario/torch', x: 20, y: 24, base: 14 }]);
});

it('una cobertura no puede colgar', () => {
  const covers = [{ ...box, gid: 18 }];
  expect(() => convertRoom(mapWith({ covers }), tilesets)).toThrow('tiene que ser un decorado');
});

describe('peligros', () => {
  const hazards = (objects: object[]) => [{ name: 'peligros', type: 'objectgroup', objects }];
  const belt = { ...box, gid: 19 };

  it('de una cinta y de una prensa queda el piso que ocupan', () => {
    const extra = hazards([belt, { ...belt, id: 8, gid: 20, y: 40 }]);
    expect(convertRoom(mapWith({ covers: [], extra }), tilesets).hazards).toEqual([
      { type: 'belt', area: { x: 28, y: 16, width: 24, height: 14 } },
      { type: 'press', area: { x: 28, y: 26, width: 24, height: 14 } },
    ]);
  });

  it('avisa si se enciman con una caja', () => {
    expect(() => convertRoom(mapWith({ extra: hazards([belt]) }), tilesets)).toThrow('se encima');
  });

  it('en su capa no va otra cosa', () => {
    const extra = hazards([{ ...box, id: 9 }]);
    expect(() => convertRoom(mapWith({ covers: [], extra }), tilesets)).toThrow('Cinta o Prensa');
  });
});

describe('plataformas', () => {
  const raised = (...data: number[]) => ({ name: 'altura', type: 'tilelayer', data });
  const bone = { ...box, gid: 11, x: 50, y: 20, width: 16, height: 6 };
  const far = spawns.map((spawn) => ({ ...spawn, x: 5, y: 40 }));

  it('lo pintado es la parte de arriba, y lo que apoya ahí queda en altura', () => {
    const extra = [
      raised(0, 1, 0, 0),
      { name: 'decorado', type: 'objectgroup', objects: [bone, { ...bone, id: 8, x: 10 }] },
    ];
    const room = convertRoom(mapWith({ covers: [], players: far, extra }), tilesets);
    expect(room.platforms).toEqual({
      height: 24,
      cells: [null, 0, null, null],
      areas: [{ x: 32, y: 24, width: 32, height: 24 }],
    });
    expect(room.decorations).toEqual([
      // Se ve en el mismo lugar, pero apoya en el piso de una fila más abajo.
      { sprite: 'escenario/bone', x: 50, y: 44, base: 24 },
      { sprite: 'escenario/bone', x: 10, y: 20 },
    ]);
  });

  it.each([
    ['una caja encima', { extra: [raised(1, 1, 0, 0)] }, 'objeto 7: ocupa el lugar'],
    [
      'una caja metida en el frente',
      { covers: [{ ...box, y: 48 }], extra: [raised(0, 1, 0, 0)] },
      'objeto 7: ocupa el lugar',
    ],
    ['un jugador encima', { extra: [raised(1, 0, 0, 0)] }, 'objeto 1: está sobre una plataforma'],
    ['pintada en la última fila', { extra: [raised(0, 0, 1, 0)] }, 'no entra el frente'],
  ])('%s es un error', (_name, changes, message) => {
    expect(() => convertRoom(mapWith(changes), tilesets)).toThrow(message);
  });
});

describe('un mapa mal hecho nombra la capa y el objeto', () => {
  const wall = { ...box, gid: 10, width: 64, height: 56 };
  it.each([
    [
      'una pared entre las coberturas',
      { covers: [wall] },
      'coberturas → objeto 7: es de tipo Pared',
    ],
    ['un objeto sin pieza', { covers: [{ ...box, gid: undefined }] }, 'coberturas → objeto 7'],
    ['un objeto estirado', { covers: [{ ...box, width: 50 }] }, 'objeto 7: cambió de tamaño'],
    ['un objeto girado', { covers: [{ ...box, rotation: 90 }] }, 'objeto 7: está girado'],
    ['un objeto espejado', { covers: [{ ...box, gid: 0x8000000d }] }, 'objeto 7: está espejado'],
    [
      'una cobertura sin forma de colisión',
      { covers: [{ ...box, gid: 12 }] },
      'objeto 7: a la pieza escenario/keg le falta',
    ],
    [
      'una colisión ovalada',
      { covers: [{ ...box, gid: 14 }] },
      'objeto 7: la colisión de la pieza escenario/barrel',
    ],
    [
      'sin lugar para los enemigos',
      { players: spawns.slice(1) },
      'por lo menos un punto de tipo Enemigos',
    ],
    ['tres jugadores', { players: spawns.slice(0, 4) }, 'apariciones: hacen falta 4'],
    [
      'una aparición desconocida',
      { players: [...spawns, { ...spawns[0], id: 9, type: 'Dragon' }] },
      'apariciones → objeto 9',
    ],
    [
      'una capa desconocida',
      { extra: [{ name: 'techo', type: 'tilelayer', data: [] }] },
      'capa techo',
    ],
    [
      'una capa corrida',
      { extra: [{ name: 'paredes', type: 'objectgroup', objects: [], offsetx: 5 }] },
      'capa paredes: está corrida',
    ],
  ])('%s', (_name, changes, message) => {
    expect(() => convertRoom(mapWith(changes), tilesets)).toThrow(message);
  });

  it('junta todos los errores', () => {
    const convert = () =>
      convertRoom(mapWith({ covers: [{ ...box, rotation: 90 }], players: [] }), tilesets);
    expect(convert).toThrow('objeto 7');
    expect(convert).toThrow('apariciones');
  });

  it('una capa que falta', () => {
    const map = mapWith();
    expect(() => convertRoom({ ...map, layers: map.layers.slice(1) }, tilesets)).toThrow(
      'capa piso: falta',
    );
  });

  it('un mapa guardado con otras opciones dice cuál cambiar', () => {
    expect(() => convertRoom({ ...mapWith(), infinite: true }, tilesets)).toThrow('infinite');
  });
});
