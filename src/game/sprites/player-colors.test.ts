import { describe, expect, it } from 'vitest';
import colors from '../../../sprites/generados/personajes/colores.json';
import { playerBorder, playerColor, recolor } from './player-colors';

it.each([
  [0, 'celeste', 0x6edcfa],
  [1, 'amarillo', 0xfff682],
  [2, 'naranja', 0xff9e52],
  [3, 'turquesa', 0x4ef0d6],
] as const)('el jugador %d es %s', (id, _name, color) => {
  expect(playerColor(colors, id)).toBe(color);
});

it.each([
  [0, 0xbdeffc],
  [1, 0xfffac6],
  [2, 0xffd3b1],
  [3, 0xaff8ec],
] as const)('el arma del jugador %d lleva el borde de su personaje', (id, border) => {
  expect(playerBorder(colors, id)).toBe(border);
});

describe('el cuerpo de cada jugador', () => {
  const rgb = (color: string) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
  const image = (shades: readonly string[], alpha = 255) =>
    Uint8ClampedArray.from(shades.flatMap((shade) => [...rgb(shade), alpha]));
  const recolored = (pixels: Uint8ClampedArray, id: 0 | 1 | 2 | 3) => {
    recolor(pixels, colors, id);
    return pixels;
  };

  it.each([
    [0, colors.p1],
    [1, colors.p2],
    [2, colors.p3],
    [3, colors.p4],
  ] as const)('el jugador %d cambia sombra, medio, luz y borde', (id, shades) => {
    expect(recolored(image(colors.p1), id)).toEqual(image(shades));
  });

  it('no toca ningún otro color, ni uno casi igual, ni lo transparente', () => {
    const others = image(['#ffffff', '#000000', '#144679']);
    expect(recolored(others.slice(), 1)).toEqual(others);
    const clear = image(colors.p1, 0);
    expect(recolored(clear.slice(), 1)).toEqual(clear);
  });
});
