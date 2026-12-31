import { expect, it } from 'vitest';
import { MuzzleBlasts } from './muzzle-blasts';
import type { EffectEvent } from './pick-effects';

const blast: EffectEvent = { type: 'explosion', position: { x: 0, y: 0 }, height: 0, radius: 40 };

it('los Blast del arma de un jugador no se enciman, aunque salgan dos en el mismo disparo', () => {
  const muzzles = new MuzzleBlasts();
  const own = { ...blast, muzzleOf: 0 } as const;
  expect([0, 0, 100, 200].map((now) => muzzles.lets(own, now))).toEqual([true, false, false, true]);
});

it('los de otro jugador, y los que estallan donde pegó un tiro, se ven siempre', () => {
  const muzzles = new MuzzleBlasts();
  muzzles.lets({ ...blast, muzzleOf: 0 }, 0);
  expect(muzzles.lets({ ...blast, muzzleOf: 1 }, 0)).toBe(true);
  expect([muzzles.lets(blast, 0), muzzles.lets(blast, 0)]).toEqual([true, true]);
});
