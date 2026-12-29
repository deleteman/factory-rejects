import { expect, it } from 'vitest';
import { isShown, lingerInFront } from './health-drop-look';

const DURATION = 360;
const shown = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => isShown(from + index, DURATION));

it('se ve siempre, y el último segundo y medio titila', () => {
  expect(new Set(shown(0, DURATION - 90))).toEqual(new Set([true]));
  expect(new Set(shown(DURATION - 90, DURATION))).toEqual(new Set([true, false]));
});

it('al final titila más rápido', () => {
  const changes = (from: number, to: number) =>
    shown(from, to).filter((now, index, all) => index > 0 && now !== all[index - 1]).length;
  expect(changes(DURATION - 40, DURATION)).toBeGreaterThan(changes(DURATION - 90, DURATION - 50));
});

it('gira entera, pero de canto pasa rápido: casi siempre se ve que es una cruz', () => {
  const widths = Array.from({ length: 360 }, (_, degrees) => {
    const angle = (degrees * Math.PI) / 180;
    return Math.abs(lingerInFront({ x: Math.cos(angle), y: Math.sin(angle) }).x);
  });
  expect(Math.min(...widths)).toBeLessThan(0.05);
  expect(widths.filter((width) => width < 0.5).length / 360).toBeLessThan(0.22);
});
