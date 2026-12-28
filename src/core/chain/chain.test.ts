import { describe, expect, it } from 'vitest';
import chain from '../../../content/cadena.json';
import pieces from '../../../content/piezas.json';
import { contentFiles } from '../content/schemas';
import { planChain, projectileOf } from './chain';

const content = { pieces: contentFiles.pieces.schema.parse(pieces), chain };

/** Lo que sale de un disparo, en pocas palabras: `2 nail +3` son dos clavos con 3 rebotes. */
function plan(slots: readonly (string | null)[], weapon: readonly string[]): string[] {
  return planChain({ slots, weapon }, content).map(
    ({ piece, copies, bounces }) => `${copies} ${piece} +${bounces}`,
  );
}

describe('la cadena', () => {
  it('con Double y Bounce en los slots fijos, un Nail sale dos veces y rebota', () => {
    expect(plan(['double', 'bounce', null], ['nail'])).toEqual(['2 nail +3']);
  });

  it('ejecuta primero los slots fijos y después las piezas del arma', () => {
    expect(plan(['nail', 'bounce', null], ['nail'])).toEqual(['1 nail +0', '1 nail +3']);
  });

  it.each([
    ['entre dos piezas', [null, 'double', null, 'bounce']],
    ['al principio y al final', ['double', 'bounce', null]],
  ])('un slot vacío no cambia nada: %s', (_name, slots) => {
    expect(plan(slots, ['nail'])).toEqual(['2 nail +3']);
  });

  it('cada pieza conserva sus números', () => {
    expect(planChain({ slots: [], weapon: ['nail'] }, content)).toEqual([
      { piece: 'nail', speed: 600, damage: 10, copies: 1, bounces: 0 },
    ]);
  });
});

describe('modificadores y multiplicadores', () => {
  it('se aplican al próximo proyectil, y no a los que vienen después', () => {
    expect(plan([], ['double', 'nail', 'nail'])).toEqual(['2 nail +0', '1 nail +0']);
  });

  it('si no queda ningún proyectil después, se aplican al anterior', () => {
    expect(plan([], ['nail', 'double', 'bounce'])).toEqual(['2 nail +3']);
  });

  it('al anterior se le suman a los que ya tenía', () => {
    expect(plan(['double', 'bounce', null], ['nail', 'double', 'bounce'])).toEqual(['4 nail +6']);
  });

  it('dos Double seguidos sacan cuatro, y dos Bounce suman sus rebotes', () => {
    expect(plan(['double', 'double', null], ['nail'])).toEqual(['4 nail +0']);
    expect(plan(['bounce', 'bounce', null], ['nail'])).toEqual(['1 nail +6']);
  });
});

describe('una cadena sin ningún proyectil', () => {
  it.each([
    ['vacía', [null, null, null]],
    ['sin slots', []],
  ])('%s, dispara un clavo débil', (_name, slots) => {
    expect(planChain({ slots, weapon: [] }, content)).toEqual([
      { piece: 'weakNail', speed: 600, damage: 5, copies: 1, bounces: 0 },
    ]);
  });

  it('el clavo débil recibe los modificadores', () => {
    expect(plan(['double', null, null], ['bounce'])).toEqual(['2 weakNail +3']);
  });
});

it('es una función pura: no cambia lo que recibe, y repite el resultado', () => {
  const build = { slots: ['double', null, 'bounce'], weapon: ['nail', 'double'] };
  const before = JSON.stringify({ build, content });
  expect(planChain(build, content)).toEqual(planChain(build, content));
  expect(JSON.stringify({ build, content })).toBe(before);
});

it('una pieza que no existe es un error que la nombra', () => {
  expect(() => plan(['doble'], ['nail'])).toThrow('doble');
});

it('pedir como proyectil una pieza que no lo es también es un error', () => {
  expect(() => projectileOf(content.pieces, 'bounce')).toThrow('bounce');
});
