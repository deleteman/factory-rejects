import { expect, it } from 'vitest';
import { signLook, signCorner } from './sign-look';

it('el cartel sube, se queda un momento, se apaga y desaparece', () => {
  const looks = Array.from({ length: 90 }, (_, age) => signLook(age));
  expect(looks[0]).toEqual({ lift: 0, alpha: 1, scale: 1 });
  expect(looks[30]).toEqual({ lift: 10, alpha: 1, scale: 1 });
  expect(looks[60]?.alpha).toBeLessThan(1);
  expect(looks[89]).toBeNull();
});

it('un grito aparece al doble y enseguida queda del tamaño de siempre', () => {
  expect(signLook(0, true)?.scale).toBe(2);
  expect(signLook(10, true)?.scale).toBe(1);
});

const SCREEN = { x: 100, y: 200, width: 640, height: 360 };
const LABEL = { width: 60, height: 18 };

it('va centrado sobre quien la agarró, en píxeles enteros', () => {
  expect(signCorner({ x: 400.4, y: 400 }, LABEL, SCREEN)).toEqual({ x: 370, y: 382 });
});

it('contra un borde se corre, para que se lea entero', () => {
  expect(signCorner({ x: 105, y: 205 }, LABEL, SCREEN)).toEqual({ x: 102, y: 202 });
  expect(signCorner({ x: 739, y: 400 }, LABEL, SCREEN)).toEqual({ x: 678, y: 382 });
});
