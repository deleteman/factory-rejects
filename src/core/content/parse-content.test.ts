import { describe, expect, it } from 'vitest';
import players from '../../../content/jugadores.json';
import chassis from '../../../content/chasis.json';
import covers from '../../../content/coberturas.json';
import enemies from '../../../content/enemigos.json';
import pieces from '../../../content/piezas.json';
import chain from '../../../content/cadena.json';
import { projectileOf } from '../chain/chain';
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
    expect(projectileOf(content.pieces, 'nail').damage).toBe(10);
  });

  it('la Pistol tira 3 veces por segundo, y un clavo vuela entre 430 y 640', () => {
    const content = parseContent(validFiles);
    expect(content.chassis.pistol.shotsPerSecond).toBe(3);
    const { speed } = projectileOf(content.pieces, 'nail');
    expect(speed).toBeGreaterThanOrEqual(430);
    expect(speed).toBeLessThanOrEqual(640);
  });
});

describe('la vida', () => {
  it('un jugador tiene 100, y tras un golpe pasa medio segundo sin recibir daño', () => {
    const content = parseContent(validFiles);
    expect(content.players.health).toBe(100);
    expect(content.players.hit.protection).toBe(0.5);
    expect(content.enemies.rat.damage).toBe(10);
  });

  it('la sala vuelve a empezar en menos de 2 segundos', () => {
    expect(parseContent(validFiles).players.restartDelay).toBeLessThan(2);
  });
});

describe('la Rat', () => {
  it('aguanta 20, o sea 2 clavos, y corre a 120 píxeles por segundo', () => {
    const { rat } = parseContent(validFiles).enemies;
    expect(rat).toMatchObject({ health: 20, runSpeed: 120 });
  });

  it('avisa medio segundo antes del brinco, que alcanza para subir a una plataforma', () => {
    const { hop } = parseContent(validFiles).enemies.rat;
    expect(hop.warning).toBe(0.5);
    expect(hop.height).toBeGreaterThan(24);
  });
});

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
    ['una pieza que no existe', { slots: [null, null, null], weapon: ['clavo'] }, 'weapon.0'],
    ['una pieza inexistente en un slot', { slots: [null, 'x', null], weapon: [] }, 'slots.1'],
    ['un slot de menos', { slots: [null, null], weapon: ['nail'] }, 'slots'],
    [
      'cuatro piezas en el arma',
      { slots: [null, null, null], weapon: Array(4).fill('nail') },
      'weapon',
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
