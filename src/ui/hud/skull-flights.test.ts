import { describe, expect, it } from 'vitest';
import { flightPoint, SkullFlights, type NewSkull } from './skull-flights';

const LONG = 200;
const skull = (x: number, more: Partial<NewSkull> = {}): NewSkull => ({
  ...{ playerId: 0, small: false, from: { x, y: 100 } },
  ...more,
});

/** Los que se ven en cada uno de esos pasos. */
function watch(flights: SkullFlights, from: number, ticks = LONG) {
  return Array.from({ length: ticks }, (_, index) => flights.shown(from + index));
}

describe('las calaveras', () => {
  it('giran un instante en su lugar, vuelan y llegan', () => {
    const flights = new SkullFlights();
    flights.add([skull(50)], 0);
    const progress = watch(flights, 0).map(([first]) => first?.progress);
    expect(progress.slice(0, 15)).toEqual(Array(15).fill(0));
    expect(progress[40]).toBeGreaterThan(0);
    expect(progress.at(-1)).toBeUndefined();
    // Llega antes de que se pueda cortar en x3, que da un segundo y medio.
    expect(progress.indexOf(undefined)).toBeLessThan(75);
  });

  it('cada uno tiene la suya, también si la baja es de los dos', () => {
    const flights = new SkullFlights();
    flights.add([skull(50), skull(50, { playerId: 1 })], 0);
    expect(flights.shown(0).map(({ playerId }) => playerId)).toEqual([0, 1]);
    expect(flights.shown(40).map(({ playerId }) => playerId)).toEqual([0, 1]);
  });

  it('las que salen a la vez se juntan en una sola, que vale por todas', () => {
    const flights = new SkullFlights();
    flights.add([skull(50), skull(80)], 0);
    flights.add([skull(20)], 6);
    expect(flights.shown(6).map(({ at }) => at.x)).toHaveLength(3);
    expect(flights.shown(40)).toHaveLength(1);
    expect(flights.pending(0)).toBe(3);
  });

  it('antes de volar ya están todas en el mismo lugar', () => {
    const flights = new SkullFlights();
    flights.add([skull(50), skull(90)], 0);
    const last = watch(flights, 0).findLast((shown) => shown.length === 2);
    const [a, b] = last ?? [];
    expect(Math.abs((a?.at.x ?? 0) - (b?.at.x ?? 99))).toBeLessThan(8);
  });

  it('las que salen más tarde, o lejos, van por su cuenta', () => {
    const flights = new SkullFlights();
    flights.add([skull(50), skull(500)], 0);
    flights.add([skull(60)], 19);
    expect(flights.shown(25).filter(({ progress }) => progress > 0)).toHaveLength(2);
    expect(flights.shown(45)).toHaveLength(3);
  });

  it('no cuentan hasta que llegan', () => {
    const flights = new SkullFlights();
    flights.add([skull(50), skull(60)], 0);
    expect(flights.pending(0)).toBe(2);
    expect(flights.pending(1)).toBe(0);
    flights.shown(LONG);
    expect(flights.pending(0)).toBe(0);
  });

  it('si la Streak se cortó, las que venían en camino ya no cuentan', () => {
    const flights = new SkullFlights();
    flights.add([skull(50)], 0);
    flights.forget(0);
    flights.add([skull(55)], 4);
    expect(flights.pending(0)).toBe(1);
  });
});

it('vuela en curva, sin salirse del rectángulo entre el enemigo y el panel', () => {
  const start = { x: 400, y: 200 };
  const end = { x: 200, y: 20 };
  expect(flightPoint(start, end, 0)).toEqual(start);
  expect(flightPoint(start, end, 1)).toEqual(end);
  const { x, y } = flightPoint(start, end, 0.6);
  const doneX = (400 - x) / 200;
  const doneY = (200 - y) / 180;
  expect(doneX).toBeGreaterThan(doneY + 0.15);
  expect(doneX).toBeLessThan(1);
  expect(doneY).toBeGreaterThan(0);
});
