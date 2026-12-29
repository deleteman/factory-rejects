import { expect, it } from 'vitest';
import chassis from '../../sprites/generados/iconos/armas.json';
import large from '../../sprites/generados/iconos/piezas.json';
import small from '../../sprites/generados/iconos/piezas_chicas.json';
import pieces from '../../content/piezas.json';
import { CHASSIS_NAMES } from '../core/content/schemas';

it.each([
  ['grande', large],
  ['chico', small],
])('hay un ícono %s por pieza', (_size, { cuadros }) => {
  expect(Object.keys(cuadros).sort()).toEqual(Object.keys(pieces).sort());
});

it('hay un ícono por chasis', () => {
  expect(Object.keys(chassis.cuadros).sort()).toEqual([...CHASSIS_NAMES].sort());
});
