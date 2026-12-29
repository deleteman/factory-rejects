import { describe, expect, it } from 'vitest';
import {
  DamageNumbers,
  MAX_NEW_PER_FRAME,
  MAX_SHOWN,
  numberLook,
  placeOf,
  shownAmount,
  type Blow,
} from './damage-numbers';

const blow = (changes: Partial<Blow> = {}): Blow => ({
  ...{
    playerId: 0,
    barrel: false,
    enemy: 0,
    damage: 10,
    critical: false,
    at: { x: 100, y: 100 },
    ...changes,
  },
});
const CRITICAL = { damage: 20, critical: true };
const amounts = (numbers: DamageNumbers, tick: number) =>
  numbers.shown(tick).map(({ playerId, enemy, amount }) => [playerId, enemy, amount]);
/** Cuánto está cada uno a la derecha de donde pegó. */
const offsets = (numbers: DamageNumbers, tick: number) =>
  numbers.shown(tick).map((number) => placeOf(number, tick).x - 100);

describe('qué números se ven', () => {
  it('los tiros seguidos de una SMG se suman en uno solo', () => {
    const numbers = new DamageNumbers();
    for (let tick = 0; tick <= 60; tick += 6) numbers.add([blow({ damage: 3.5 })], tick);
    expect(amounts(numbers, 60)).toEqual([[0, 0, 11 * 3.5]]);
  });

  it('si ya empezó a irse, el próximo golpe tiene el suyo', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow()], 0);
    numbers.add([blow()], 20);
    expect(amounts(numbers, 20)).toEqual([
      [0, 0, 10],
      [0, 0, 10],
    ]);
  });

  it('cada jugador y cada enemigo tienen el suyo', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow(), blow({ playerId: 1 }), blow({ enemy: 1 }), blow()], 0);
    expect(amounts(numbers, 0)).toEqual([
      [0, 0, 20],
      [1, 0, 10],
      [0, 1, 10],
    ]);
  });

  it('el crítico va aparte, y solo se suma con los que pegan a la vez', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow(), blow(CRITICAL)], 0);
    numbers.add([blow(CRITICAL)], 2);
    numbers.add([blow(CRITICAL)], 20);
    const criticals = numbers.shown(20).filter(({ critical }) => critical);
    expect(criticals.map(({ amount }) => amount)).toEqual([40, 20]);
  });

  it('un daño muy chico no se muestra como cero', () => {
    expect([0.2, 3.5, 7].map((amount) => shownAmount({ amount }))).toEqual([1, 4, 7]);
  });

  it('en un cuadro aparecen hasta el tope: primero los críticos y los más fuertes', () => {
    const numbers = new DamageNumbers();
    const many = Array.from({ length: 30 }, (_blow, enemy) => blow({ enemy, damage: enemy + 1 }));
    numbers.add([...many, blow({ enemy: 99, damage: 2, critical: true })], 0);
    const shown = numbers.shown(0);
    expect(shown).toHaveLength(MAX_NEW_PER_FRAME);
    expect(shown[0]).toMatchObject({ enemy: 99, critical: true });
    expect(shown[1]).toMatchObject({ enemy: 29 });
  });

  it('tampoco se juntan demasiados entre varios cuadros', () => {
    const numbers = new DamageNumbers();
    for (let enemy = 0; enemy < 100; enemy++) numbers.add([blow({ enemy })], 0);
    expect(numbers.shown(0)).toHaveLength(MAX_SHOWN);
  });

  it('al cambiar de sala no queda ninguno', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow()], 0);
    numbers.clear();
    expect(numbers.shown(0)).toEqual([]);
  });
});

describe('cómo se mueven', () => {
  const look = (critical: boolean, tick: number, changedAt = 0) =>
    numberLook({ critical, barrel: false, changedAt }, tick);

  it('espera quieto, sube cada vez más rápido mientras se apaga, y desaparece', () => {
    expect(look(false, 8)).toEqual({ lift: 0, alpha: 1, scale: 1 });
    const lifts = [8, 16, 24, 32].map((tick) => look(false, tick)?.lift ?? 0);
    const climbs = lifts.slice(1).map((lift, index) => lift - (lifts[index] ?? 0));
    expect(climbs).toEqual(climbs.toSorted((a, b) => a - b));
    const alphas = [8, 16, 24, 32].map((tick) => look(false, tick)?.alpha ?? 0);
    expect(alphas).toEqual(alphas.toSorted((a, b) => b - a));
    expect(look(false, 34)).toBeNull();
  });

  it('el crítico aparece de golpe en su lugar, al doble, y así espera más que los otros', () => {
    expect(look(true, 0)).toEqual({ lift: 0, alpha: 1, scale: 2 });
    expect(look(true, 22)).toEqual({ lift: 0, alpha: 1, scale: 2 });
    expect(look(true, 34)).toMatchObject({ scale: 1 });
  });

  it('el de un barril espera quieto a que se vaya el fuego', () => {
    // La explosión dura 27 pasos: 9 cuadros, a 20 por segundo.
    const barrel = { critical: false, barrel: true, changedAt: 0 };
    expect(numberLook(barrel, 27)).toEqual({ lift: 0, alpha: 1, scale: 1 });
    expect(numberLook(barrel, 54)).toBeNull();
  });

  it('el de un barril no se mezcla con los tiros de quien lo encendió', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow(), blow({ barrel: true, damage: 40 })], 0);
    expect(amounts(numbers, 0)).toEqual([
      [0, 0, 40],
      [0, 0, 10],
    ]);
  });

  it('al aparecer empuja a los que tapa: el de la izquierda a la izquierda, y al revés', () => {
    const numbers = new DamageNumbers();
    const beside = (enemy: number, x: number) => blow({ enemy, at: { x, y: 100 } });
    numbers.add([beside(1, 90), beside(2, 110), beside(3, 300)], 0);
    numbers.add([blow(CRITICAL)], 1);
    expect(offsets(numbers, 1)).toEqual([-10, 10, 200, 0]);
    const [left = 0, right = 0, far, critical] = offsets(numbers, 8);
    expect(left).toBeLessThan(-20);
    expect(right).toBeGreaterThan(20);
    expect([far, critical]).toEqual([200, 0]);
  });

  it('también empuja al que está justo atrás, que se sigue sumando en su lugar nuevo', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow()], 0);
    numbers.add([blow(CRITICAL)], 4);
    numbers.add([blow()], 8);
    expect(amounts(numbers, 12)).toEqual([
      [0, 0, 20],
      [0, 0, 20],
    ]);
    expect(Math.abs(offsets(numbers, 12)[0] ?? 0)).toBeGreaterThan(20);
  });

  it('uno nuevo aparece al costado del que todavía está quieto', () => {
    const numbers = new DamageNumbers();
    numbers.add([blow(), blow({ playerId: 1 }), blow({ playerId: 2 })], 0);
    expect(new Set(offsets(numbers, 0)).size).toBe(3);
    numbers.clear();
    numbers.add([blow(CRITICAL)], 0);
    numbers.add([blow()], 6);
    expect(Math.abs(offsets(numbers, 6)[1] ?? 0)).toBeGreaterThan(15);
  });

  it('si no hay lugar cerca, aparece igual donde pegó', () => {
    const numbers = new DamageNumbers();
    const crowd = Array.from({ length: 9 }, (_blow, enemy) => blow({ enemy }));
    numbers.add(crowd, 0);
    expect(offsets(numbers, 0).at(-1)).toBe(0);
  });
});
