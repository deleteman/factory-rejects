import { describe, expect, it } from 'vitest';
import players from '../../../content/jugadores.json';
import chassis from '../../../content/chasis.json';
import covers from '../../../content/coberturas.json';
import enemies from '../../../content/enemigos.json';
import puddles from '../../../content/charcos.json';
import streak from '../../../content/streak.json';
import pieces from '../../../content/piezas.json';
import floorWeapons from '../../../content/armas-piso.json';
import waves from '../../../content/oleadas.json';
import healthDrops from '../../../content/vida.json';
import hazards from '../../../content/peligros.json';
import throwing from '../../../content/tirar.json';
import chain from '../../../content/cadena.json';
import { parseContent } from './parse-content';
import { testContent } from './test-content';

const { room } = testContent;

const validFiles = {
  'jugadores.json': players,
  'chasis.json': chassis,
  'piezas.json': pieces,
  'cadena.json': chain,
  'coberturas.json': covers,
  'enemigos.json': enemies,
  'oleadas.json': waves,
  'charcos.json': puddles,
  'streak.json': streak,
  'armas-piso.json': floorWeapons,
  'vida.json': healthDrops,
  'tirar.json': throwing,
  'peligros.json': hazards,
  'salas/sala-1.tmj': room,
};

describe('contenido del juego', () => {
  it('un jugador corre a 165 píxeles por segundo', () => {
    expect(parseContent(validFiles).players.runSpeed).toBe(165);
  });

  it('el cuerpo de un jugador es un círculo de 8 píxeles de radio', () => {
    expect(parseContent(validFiles).players.bodyRadius).toBe(8);
  });

  it('una cobertura aguanta 40 de daño, y un clavo hace 10', () => {
    const content = parseContent(validFiles);
    expect(content.covers.health).toBe(40);
    expect(content.pieces.nail).toMatchObject({ damage: 10 });
  });

  it.each([
    ['pistol', 60, 3, 1, 0.1],
    ['smg', 200, 10, 0.35, 0.05],
    ['cannon', 16, 1, 4, 0.15],
  ] as const)('%s: %d tiros, %d por segundo, daño × %d y crítico %d', (...expected) => {
    const [name, shots, shotsPerSecond, damageFactor, critChance] = expected;
    const chassis = parseContent(validFiles).chassis[name];
    expect(chassis).toMatchObject({ shots, shotsPerSecond, damageFactor, critChance });
  });

  it('un Gunner dispara cada 2 segundos, con medio de aviso, balas de 215 que sacan 10', () => {
    const { gunner } = parseContent(validFiles).enemies.kinds;
    expect(gunner).toMatchObject({ health: 30, runSpeed: 90 });
    expect(gunner?.gun).toMatchObject({
      ...{ interval: 2, warning: 0.5, bullet: { speed: 215, damage: 10 } },
    });
    // Ni lastima al tocar, ni se lo aplasta.
    expect(gunner).not.toHaveProperty('touch');
    expect(gunner).not.toHaveProperty('crushable');
  });

  it('un crítico pega el doble', () => {
    expect(parseContent(validFiles).chain.critFactor).toBe(2);
  });

  it('un clavo vuela entre 430 y 640', () => {
    const { speed } = pieces.nail;
    expect(speed).toBeGreaterThanOrEqual(430);
    expect(speed).toBeLessThanOrEqual(640);
  });
});

it('cae un arma cada 15 segundos por jugador, y trae más piezas cuanto más alta es la Streak', () => {
  const { floorWeapons: weapons, streak: streaks, enemies: foes } = parseContent(validFiles);
  expect(weapons).toMatchObject({ interval: 15, limit: 8 });
  expect(streaks.levels.x1.pieces).toEqual({ one: 70, two: 25, three: 5 });
  expect(streaks.levels.x2.pieces).toEqual({ one: 35, two: 50, three: 15 });
  expect(streaks.levels.x3.pieces).toEqual({ one: 15, two: 45, three: 40 });
  const drops = Object.entries(foes.kinds).map(([kind, { weaponDrop }]) => [kind, weaponDrop]);
  expect(drops).toEqual([
    ['rat', 0.02],
    ['gunner', 0.1],
    ['brick', 0.4],
  ]);
});

it('la vida cura 20 y dura 6 segundos, y la sueltan más los más grandes', () => {
  const { healthDrops, enemies: foes } = parseContent(validFiles);
  expect(healthDrops).toMatchObject({ heal: 20, duration: 6 });
  const drops = Object.entries(foes.kinds).map(([kind, { healthDrop }]) => [kind, healthDrop]);
  expect(drops).toEqual([
    ['rat', 0.04],
    ['gunner', 0.15],
    ['brick', 0.5],
  ]);
});

it('la próxima oleada entra con 2 enemigos o menos, y cada jugador más trae una vez y media más', () => {
  expect(parseContent(validFiles).waves).toMatchObject({ enterWith: 2, perPlayer: 1.5 });
});

it('tirar suelta el 60% en hasta 8 ejecuciones, y la pistola básica trae Nail y 15 tiros', () => {
  const content = parseContent(validFiles);
  expect(content.throwing).toMatchObject({ damageShare: 0.6, executions: 8, returnDuration: 0.5 });
  expect(content.floorWeapons.basic).toMatchObject({ delay: 1.5, pieces: ['nail'], shots: 15 });
});

it('la pistola básica solo puede traer piezas que existan', () => {
  const basic = { ...floorWeapons.basic, pieces: ['clavo'] };
  const files = { ...validFiles, 'armas-piso.json': { ...floorWeapons, basic } };
  expect(() => parseContent(files)).toThrow('content/armas-piso.json → basic.pieces.0');
});

it('se empieza solo con la Pistol con Nail y los slots vacíos', () => {
  expect(parseContent(validFiles).players.startingBuild).toEqual({
    slots: [null, null, null],
    weapons: { pistol: ['nail'], smg: null, cannon: null },
  });
});

describe('la vida', () => {
  it('un jugador tiene 100, y tras un golpe pasa medio segundo sin recibir daño', () => {
    const content = parseContent(validFiles);
    expect(content.players.health).toBe(100);
    expect(content.players.hit.protection).toBe(0.5);
    expect(content.enemies.kinds.rat?.touch).toEqual({ damage: 10 });
  });

  it('la sala vuelve a empezar en menos de 2 segundos', () => {
    expect(parseContent(validFiles).players.restartDelay).toBeLessThan(2);
  });
});

describe('los charcos', () => {
  const content = parseContent(validFiles);

  it('el ácido dura 4 segundos y frena un 40%. La lava dura 2,5 y enciende barriles', () => {
    expect(content.puddles.limit).toBe(8);
    expect(content.puddles.kinds).toEqual({
      acid: { duration: 4, damage: { enemies: 10, players: 5 }, slow: 0.4 },
      lava: { duration: 2.5, damage: { enemies: 40, players: 12 }, lightsBarrels: true },
    });
  });

  it('chico con una Rat, mediano con un Gunner y grande con un Brick', () => {
    const { rat, gunner, brick } = content.enemies.kinds;
    expect([rat, gunner, brick].map((kind) => kind?.puddle)).toEqual(['small', 'medium', 'large']);
  });

  it('hasta el más grande se cruza de un salto', () => {
    const { airSpeed, duration } = content.players.jump;
    expect(content.puddles.sizes.large.width).toBeLessThan(airSpeed * duration);
  });
});

describe('la Streak', () => {
  it('sube con 1, 6 y 14 bajas, y da 2,5, 2 y 1,5 segundos. Cortada, x3 queda con 6', () => {
    expect(parseContent(validFiles).streak).toMatchObject({
      sharedWindow: 2,
      levels: {
        x1: { from: 1, time: 2.5, cutTo: 0 },
        x2: { from: 6, time: 2, cutTo: 0 },
        x3: { from: 14, time: 1.5, cutTo: 6 },
      },
    });
  });

  it.each([
    ['un nivel que empieza antes que el anterior', { x2: { from: 20, time: 2, cutTo: 0 } }],
    ['uno que al cortarse no baja', { x3: { from: 14, time: 1.5, cutTo: 14 } }],
  ])('rechaza %s', (_name, change) => {
    const levels = { ...streak.levels, ...change };
    const files = { ...validFiles, 'streak.json': { ...streak, levels } };
    expect(() => parseContent(files)).toThrow('content/streak.json → levels');
  });

  it('solo el Brick la vuelve a llenar', () => {
    const { kinds } = parseContent(validFiles).enemies;
    expect(Object.keys(kinds).filter((kind) => kinds[kind]?.refillsStreak)).toEqual(['brick']);
  });
});

describe('la Rat', () => {
  it('aguanta 20, o sea 2 clavos, y corre a 120 píxeles por segundo', () => {
    const { rat } = parseContent(validFiles).enemies.kinds;
    expect(rat).toMatchObject({ health: 20, runSpeed: 120 });
  });

  it('avisa medio segundo antes del brinco, que alcanza para subir a una plataforma', () => {
    const hop = parseContent(validFiles).enemies.kinds.rat?.hop;
    expect(hop?.warning).toBe(0.5);
    expect(hop?.height).toBeGreaterThan(24);
  });
});

const empty = [null, null, null];
const weapons = { pistol: ['nail'], smg: null, cannon: null };

describe('un dato inválido nombra el archivo y el campo', () => {
  it('un modificador que no cambia nada', () => {
    const files = { ...validFiles, 'piezas.json': { ...pieces, nada: { type: 'modifier' } } };
    expect(() => parseContent(files)).toThrow('un modificador tiene que cambiar algo');
  });

  it.each([
    ['un texto en lugar de un número', { ...players, runSpeed: '165' }, 'runSpeed'],
    ['una velocidad negativa', { ...players, runSpeed: -1 }, 'runSpeed'],
    ['un campo que falta', { ...players, bodyRadius: undefined }, 'bodyRadius'],
    ['un campo mal escrito', { ...players, runSped: 165 }, 'runSped'],
  ])('%s', (_name, invalidPlayers, field) => {
    const parse = () => parseContent({ ...validFiles, 'jugadores.json': invalidPlayers });
    expect(parse).toThrow('content/jugadores.json');
    expect(parse).toThrow(field);
  });

  it('una pieza de un tipo que no existe', () => {
    const wrong = { ...pieces, nail: { ...pieces.nail, type: 'proyectil' } };
    const parse = () => parseContent({ ...validFiles, 'piezas.json': wrong });
    expect(parse).toThrow('content/piezas.json → nail.type');
  });

  it.each([
    [
      'una pieza que no existe',
      { slots: empty, weapons: { ...weapons, smg: ['clavo'] } },
      'weapons.smg.0',
    ],
    ['una pieza inexistente en un slot', { slots: [null, 'x', null], weapons }, 'slots.1'],
    ['un slot de menos', { slots: [null, null], weapons }, 'slots'],
    [
      'cuatro piezas en el arma',
      { slots: empty, weapons: { ...weapons, cannon: Array(4).fill('nail') } },
      'weapons.cannon',
    ],
    [
      'ningún arma',
      { slots: empty, weapons: { pistol: null, smg: null, cannon: null } },
      'weapons',
    ],
  ])('en la build inicial, %s', (_name, startingBuild, field) => {
    const files = { ...validFiles, 'jugadores.json': { ...players, startingBuild } };
    expect(() => parseContent(files)).toThrow(`content/jugadores.json → startingBuild.${field}`);
  });

  it('avisa todos los errores juntos, no solo el primero', () => {
    const parse = () =>
      parseContent({
        ...validFiles,
        'jugadores.json': { ...players, runSpeed: 0 },
        'salas/sala-1.tmj': { ...room, width: 0 },
      });
    expect(parse).toThrow('runSpeed');
    expect(parse).toThrow('width');
  });

  it('una pieza que deja un charco que no existe', () => {
    const lava = { ...pieces.lava, puddle: 'barro' };
    expect(() => parseContent({ ...validFiles, 'piezas.json': { ...pieces, lava } })).toThrow(
      'content/piezas.json → lava.puddle: no existe el charco barro',
    );
  });

  it('una oleada de un enemigo que no existe', () => {
    const kinds = { dragon: { from: 1, count: 1, growth: 0, most: 1 } };
    expect(() => parseContent({ ...validFiles, 'oleadas.json': { ...waves, kinds } })).toThrow(
      'content/oleadas.json → kinds.dragon: no existe el enemigo dragon',
    );
  });

  it('un archivo que falta', () => {
    const files = Object.entries(validFiles).filter(([file]) => file !== 'salas/sala-1.tmj');
    expect(() => parseContent(Object.fromEntries(files))).toThrow(
      'content/salas/sala-1.tmj: falta el archivo',
    );
  });

  it('un archivo que nadie lee', () => {
    expect(() => parseContent({ ...validFiles, 'jugadore.json': players })).toThrow(
      'content/jugadore.json: no tiene un esquema',
    );
  });
});
