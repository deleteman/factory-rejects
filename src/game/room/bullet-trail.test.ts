import { expect, it } from 'vitest';
import { trailLength, trailStart } from './bullet-trail';

const AT = { x: 100, y: 100 };
const RIGHT = { x: 600, y: 0 };

it('crece con lo que ya voló, hasta su largo entero', () => {
  const start = trailStart(undefined, { position: AT, velocity: RIGHT });
  expect(trailLength(start, AT, 32)).toBe(0);
  expect(trailLength(start, { x: 116, y: 100 }, 32)).toBe(0.5);
  expect(trailLength(start, { x: 300, y: 100 }, 32)).toBe(1);
});

it('en un rebote empieza de nuevo, para no atravesar la pared', () => {
  const start = trailStart(undefined, { position: AT, velocity: RIGHT });
  const position = { x: 200, y: 100 };
  const bounced = trailStart(start, { position, velocity: { x: -600, y: 0 } });
  expect(trailLength(bounced, position, 32)).toBe(0);
});

it('doblando de a poco sigue entera', () => {
  let start = trailStart(undefined, { position: AT, velocity: RIGHT });
  for (let turn = 1; turn <= 18; turn++) {
    const angle = (turn * 5 * Math.PI) / 180;
    const velocity = { x: 600 * Math.cos(angle), y: 600 * Math.sin(angle) };
    start = trailStart(start, { position: { x: 200, y: 100 + turn }, velocity });
  }
  expect(start.from).toEqual(AT);
});
