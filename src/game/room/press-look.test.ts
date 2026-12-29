import { expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { pressLook } from './press-look';

const { press } = testContent.hazards;
const INTERVAL = 180;
const WARNING = 48;
const at = (since: number) => pressLook(since, press);

it('en el paso en que lastima está justo en el piso', () => {
  expect(at(0)).toEqual({ lift: 0, alpha: 1, shadow: 1, alert: false });
});

it('antes del aviso no se ve, y con el aviso asoman ella y su sombra', () => {
  expect(at(INTERVAL - WARNING - 1)).toMatchObject({ alpha: 0, shadow: 0 });
  const soon = at(INTERVAL - WARNING + 6);
  expect(soon.alpha).toBeGreaterThan(0.3);
  expect(soon.shadow).toBeGreaterThan(0);
});

it('la placa titila en rojo solo mientras avisa', () => {
  const alerts = Array.from({ length: INTERVAL }, (_, since) => at(since).alert);
  expect(alerts.indexOf(true)).toBe(INTERVAL - WARNING);
  expect(alerts.slice(INTERVAL - WARNING)).toContain(false);
});

it('baja de a poco mientras avisa, y cae de golpe al final', () => {
  const lifts = Array.from({ length: WARNING }, (_, index) => at(INTERVAL - WARNING + index).lift);
  expect(lifts).toEqual(lifts.toSorted((a, b) => b - a));
  expect(lifts.at(-6)).toBeGreaterThan(60);
  expect(lifts.at(-1)).toBeLessThan(20);
});
