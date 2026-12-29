import { expect, it } from 'vitest';
import { isEffect, MAX_PER_FRAME, pickEffects, type EffectEvent } from './pick-effects';

const at = { position: { x: 0, y: 0 }, height: 0 };
const spark = (size: number): EffectEvent => ({ type: 'bulletHit', piece: 'saw', size, ...at });
const thrown: EffectEvent = {
  ...{ type: 'weaponExploded', playerId: 0, chassis: 'smg', executions: 8 },
  ...at,
};
const eaten: EffectEvent = { type: 'pieceEaten', playerId: 0, piece: 'saw', slot: 0, lost: null };

it('en un cuadro nunca empiezan más que el tope', () => {
  const sparks = Array.from({ length: 200 }, (_, index) => spark(index));
  expect(pickEffects(sparks)).toEqual(sparks.slice(0, MAX_PER_FRAME));
});

it('la tirada y el mordisco se ven siempre, aunque lleguen después de cien chispas', () => {
  const sparks = Array.from({ length: 100 }, () => spark(1));
  const shown = pickEffects([...sparks, thrown, eaten]);
  expect(shown).toHaveLength(MAX_PER_FRAME);
  expect(shown.slice(0, 2)).toEqual([eaten, thrown]);
});

it('solo cuenta lo que muestra algo', () => {
  expect(isEffect(thrown)).toBe(true);
  expect(isEffect({ type: 'playerJoined', playerId: 0 })).toBe(false);
});
