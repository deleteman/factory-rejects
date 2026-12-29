import { expect, it } from 'vitest';
import colors from '../../../sprites/generados/personajes/colores.json';
import { playerColor } from './player-colors';

it.each([
  [0, 'celeste', 0x6edcfa],
  [1, 'amarillo', 0xfff682],
  [2, 'naranja', 0xff9e52],
  [3, 'blanco', 0xfafaff],
] as const)('el jugador %d es %s', (id, _name, color) => {
  expect(playerColor(colors, id)).toBe(color);
});
