import { expect, it } from 'vitest';
import type { AnimationStep } from '../sprites/sprite-library';
import { Footfalls } from './footfalls';

const run = (step: number) => ({
  pose: { animation: 'correr', step } satisfies AnimationStep,
  inTheAir: false,
  isDown: false,
});
const IDLE = {
  pose: { animation: 'quieto', step: 4 } satisfies AnimationStep,
  inTheAir: false,
  isDown: false,
};
const AIR = { ...run(2), inTheAir: true };

it('suena al llegar al cuadro en que apoya, una vez por vuelta', () => {
  const feet = new Footfalls({ every: 8, at: 4 });
  const steps = Array.from({ length: 20 }, (_, step) => step).flatMap((step) => [step, step]);
  const heard = steps.filter((step) => feet.update(run(step)) === 'paso');
  expect(heard).toEqual([4, 12]);
});

it('con dos piernas, dos veces por vuelta', () => {
  const feet = new Footfalls({ every: 4, at: 2 });
  const heard = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((step) => feet.update(run(step)) === 'paso');
  expect(heard).toEqual([2, 6]);
});

it('si un cuadro lento se saltea el apoyo, suena igual', () => {
  const feet = new Footfalls({ every: 8, at: 4 });
  feet.update(run(3));
  expect(feet.update(run(5))).toBe('paso');
});

it('parado, en el aire o caído no da pasos', () => {
  const feet = new Footfalls({ every: 1, at: 0 });
  expect(feet.update(IDLE)).toBeNull();
  expect(feet.update({ ...run(1), isDown: true })).toBeNull();
  expect(feet.update({ ...run(2), isDown: true })).toBeNull();
  expect(feet.update(AIR)).toBeNull();
  expect(feet.update(AIR)).toBeNull();
});

it('al volver al piso suena la caída, una sola vez', () => {
  const feet = new Footfalls({ every: 8, at: 4 });
  feet.update(AIR);
  expect(feet.update(run(4))).toBe('caida');
  expect(feet.update(run(4))).toBeNull();
});

it('a quien cae derribado no le suena la caída del salto: ya suena su grito', () => {
  const feet = new Footfalls({ every: 8, at: 4 });
  feet.update(AIR);
  expect(feet.update({ ...IDLE, isDown: true })).toBeNull();
});
