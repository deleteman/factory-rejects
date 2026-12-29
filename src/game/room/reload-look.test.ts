import { expect, it } from 'vitest';
import { reloadFrame } from './reload-look';

const CANNON = 75;
const waiting = (cooldown: number, shots = 10) => ({ cooldown, shots });

it('la línea crece durante toda la espera, y al terminar desaparece', () => {
  const frames = Array.from({ length: CANNON }, (_tick, passed) =>
    reloadFrame(waiting(CANNON - passed), CANNON),
  );
  expect(frames[0]).toBe(0);
  expect(frames.at(-1)).toBe(31);
  expect(frames).toEqual(frames.toSorted((one, other) => Number(one) - Number(other)));
  expect(reloadFrame(waiting(0), CANNON)).toBeNull();
});

it('a la mitad de la espera, va por la mitad', () => {
  expect(reloadFrame(waiting(10), 20)).toBe(16);
});

it('no se ve si no queda ningún tiro, si no hay arma o si la espera es un instante', () => {
  expect(reloadFrame(waiting(40, 0), CANNON)).toBeNull();
  expect(reloadFrame(null, CANNON)).toBeNull();
  expect(reloadFrame(waiting(3), 6)).toBeNull();
});

it('si se acorta la espera desde el panel, no se pasa de la vuelta', () => {
  expect(reloadFrame(waiting(75), 30)).toBe(0);
});
