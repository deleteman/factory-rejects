import { expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { pressLook } from './press-look';

const { press } = testContent.hazards;
const INTERVAL = 180;
const WARNING = 48;
const at = (since: number) => pressLook(since, press);

it('en el paso en que lastima está justo en el piso', () => {
  expect(at(0)).toEqual({ lift: 0, shadow: 1, alert: false });
});

it('después de subir espera colgada, y con el aviso empieza a bajar', () => {
  const waiting = at(60);
  expect(at(INTERVAL - WARNING - 1)).toEqual(waiting);
  const soon = at(INTERVAL - WARNING + 6);
  expect(soon.lift).toBeLessThan(waiting.lift);
  expect(soon.shadow).toBeGreaterThan(waiting.shadow);
});

it('nunca salta de un lugar a otro, salvo al caer', () => {
  const lifts = Array.from({ length: INTERVAL - 5 }, (_, since) => at(since).lift);
  for (const [since, lift] of lifts.entries()) {
    expect(Math.abs(lift - (lifts[since - 1] ?? lift))).toBeLessThan(8);
  }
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
