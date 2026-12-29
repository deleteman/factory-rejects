import { describe, expect, it } from 'vitest';
import { testContent } from '../../core/content/test-content';
import { streakLook, type StreakMoment } from './streak-look';

const look = (kills: number, left: number, moment: Partial<StreakMoment> = {}) =>
  streakLook({ kills, left }, testContent, {
    ...{ tick: 1000, pending: 0, frozen: false, cutAt: null },
    ...moment,
  });

describe('la Streak al lado del panel', () => {
  it('sin bajas no se ve', () => {
    expect(look(0, 0)).toBeNull();
  });

  it('muestra las bajas, su nivel y el tiempo que queda', () => {
    expect(look(3, 150)).toMatchObject({ count: 3, level: 'x1', time: 1, color: 'x1' });
    expect(look(6, 60)).toMatchObject({ count: 6, level: 'x2', time: 0.5 });
    expect(look(14, 90)).toMatchObject({ count: 14, level: 'x3', time: 1 });
  });

  it('una baja se suma cuando llega su calavera', () => {
    expect(look(7, 120, { pending: 2 })).toMatchObject({ count: 5, level: 'x1' });
    // La primera ya abre el panel: es adonde va.
    expect(look(1, 150, { pending: 1 })).toMatchObject({ count: 0, level: 'x1' });
  });

  it('titila en rojo antes de cortarse', () => {
    const colors = (left: number, frozen = false) =>
      new Set(Array.from({ length: 40 }, (_, tick) => look(3, left, { tick, frozen })?.color));
    expect(colors(150)).toEqual(new Set(['x1']));
    expect(colors(50)).toEqual(new Set(['x1', 'warning']));
  });

  it('sin enemigos en la sala el tiempo espera, y no avisa nada', () => {
    const colors = Array.from(
      { length: 40 },
      (_, tick) => look(3, 20, { tick, frozen: true })?.color,
    );
    expect(new Set(colors)).toEqual(new Set(['x1']));
  });

  it('al cortarse queda en rojo un momento, también si volvió a cero', () => {
    expect(look(6, 120, { cutAt: 990 })).toMatchObject({ count: 6, color: 'warning' });
    expect(look(0, 0, { cutAt: 990 })).toMatchObject({ count: 0, time: 0, color: 'warning' });
    expect(look(0, 0, { cutAt: 900 })).toBeNull();
    expect(look(6, 120, { cutAt: 900 })).toMatchObject({ color: 'x2' });
  });

  it('si suma otra enseguida, ya no está cortada', () => {
    expect(look(1, 150, { cutAt: 990 })).toMatchObject({ count: 1, color: 'x1' });
  });
});
