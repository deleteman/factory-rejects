import { describe, expect, it } from 'vitest';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { readyWeapon } from '../../core/simulation/weapons/weapons';
import { panelLook } from './panel-look';

const LIMITS = {
  players: { health: 100 },
  chassis: { pistol: { shots: 60 }, smg: { shots: 200 }, cannon: { shots: 16 } },
};

type Shown = Parameters<typeof panelLook>[0];

/** El ejemplo del GDD, antes de tirar el Cannon. */
function example(changes: Partial<PlayerState> = {}): Shown {
  return {
    health: 100,
    slots: ['double', 'bounce', 'magnet'],
    nextSlot: 2,
    active: 'cannon',
    weapons: {
      pistol: readyWeapon(['saw'], 60),
      smg: readyWeapon(['acid', 'blast'], 200),
      cannon: { ...readyWeapon(['nail', 'onHit', 'blast'], 12), marked: 1 },
    },
    ...changes,
  };
}

const look = (changes: Partial<PlayerState> = {}, tick = 0) =>
  panelLook(example(changes), LIMITS, { tick });

it('muestra los slots fijos y el arma activa en el orden en que se ejecutan', () => {
  const { fixed, weapon } = look();
  expect(fixed.map(({ piece }) => piece)).toEqual(['double', 'bounce', 'magnet']);
  expect(weapon?.slots.map(({ piece }) => piece)).toEqual(['nail', 'onHit', 'blast']);
});

it('muestra la vida y los tiros que quedan, y cuánto falta para llenarlos', () => {
  expect(look({ health: 25 }).health).toBe(0.25);
  expect(look().weapon).toMatchObject({ chassis: 'cannon', shots: 12, load: 0.75 });
});

it('una barra nunca se pasa, aunque el panel haya bajado el máximo', () => {
  expect(look({ health: 500 }).health).toBe(1);
});

it('las otras dos quedan aparte, y la que falta también tiene su lugar', () => {
  expect(look().others).toEqual([
    { chassis: 'pistol', pieces: ['saw'] },
    { chassis: 'smg', pieces: ['acid', 'blast'] },
  ]);
  const { weapons } = example();
  expect(look({ active: 'pistol', weapons: { ...weapons, cannon: null } }).others).toEqual([
    { chassis: 'smg', pieces: ['acid', 'blast'] },
    { chassis: 'cannon', pieces: null },
  ]);
});

it('sin ninguna arma, no muestra ninguna activa', () => {
  const weapons = { pistol: null, smg: null, cannon: null };
  expect(look({ active: 'pistol', weapons }).weapon).toBeNull();
});

it('marca la pieza que se conserva al tirar', () => {
  expect(look().weapon?.slots.map(({ frame }) => frame)).toEqual(['pieza', 'marcada', 'pieza']);
});

describe('el slot que sigue', () => {
  const frames = (changes: Partial<PlayerState>) => look(changes).fixed.map(({ frame }) => frame);

  it('es el próximo si están los tres llenos', () => {
    expect(frames({})).toEqual(['pieza', 'pieza', 'proximo']);
  });

  it('es el primero vacío, aunque la marca esté en otro', () => {
    expect(frames({ slots: ['double', null, null], nextSlot: 0 })).toEqual([
      'pieza',
      'proximo',
      'vacio',
    ]);
  });
});

it('la recién comida se destaca un momento en su slot', () => {
  const eaten = { slot: 1, tick: 100 };
  const frameAt = (tick: number) => panelLook(example(), LIMITS, { tick, eaten }).fixed[1]?.frame;
  expect(frameAt(100)).toBe('marcada');
  expect(frameAt(200)).toBe('pieza');
});

describe('la pieza que se va a perder', () => {
  const dimmed = (changes: Partial<PlayerState>, tick: number) =>
    look(changes, tick).fixed.map((slot) => slot.dimmed);
  const seen = (changes: Partial<PlayerState>) =>
    Array.from({ length: 60 }, (_, tick) => dimmed(changes, tick).indexOf(true));

  it('titila mientras hay una pieza marcada', () => {
    expect(new Set(seen({}))).toEqual(new Set([-1, 2]));
  });

  it('sin ninguna marcada no titila nada', () => {
    const { weapons } = example();
    const cannon = readyWeapon(['nail'], 16);
    expect(new Set(seen({ weapons: { ...weapons, cannon } }))).toEqual(new Set([-1]));
  });

  it('si entra en un slot vacío no se pierde ninguna', () => {
    expect(new Set(seen({ slots: ['double', null, null] }))).toEqual(new Set([-1]));
  });
});
