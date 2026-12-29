import { describe, expect, it } from 'vitest';
import { ammoLook } from './ammo-look';

const PISTOL = 60;
const frames = (shots: number, total = PISTOL) => ammoLook({ shots }, total, 0).frame;

describe('el anillo se vacía con los tiros', () => {
  it('llena la vuelta entera con el cargador completo, y la mitad con la mitad', () => {
    expect(frames(60)).toBe(31);
    expect(frames(30)).toBe(15);
  });

  it('con un solo tiro todavía se ve un pedacito, y con ninguno, nada', () => {
    expect(frames(1, 200)).toBe(0);
    expect(frames(0)).toBeNull();
    expect(ammoLook(null, PISTOL, 0)).toEqual({ frame: null, warning: false });
  });

  it('si se baja el cargador desde el panel, no se pasa de la vuelta', () => {
    expect(frames(60, 30)).toBe(31);
  });
});

describe('titila cuando queda poco', () => {
  const warnings = (shots: number) =>
    new Set(Array.from({ length: 60 }, (_, tick) => ammoLook({ shots }, PISTOL, tick).warning));

  it('alterna entre su color y el rojo desde un quinto del cargador, y también vacía', () => {
    expect(warnings(12)).toEqual(new Set([true, false]));
    expect(warnings(0)).toEqual(new Set([true, false]));
  });

  it('con más que eso no avisa', () => {
    expect(warnings(13)).toEqual(new Set([false]));
  });

  it('la pistola básica recién caída no avisa', () => {
    expect(warnings(15)).toEqual(new Set([false]));
  });
});
