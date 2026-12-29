import { expect, it } from 'vitest';
import { leavingFrame, puddleFrame, WARNING_TICKS } from './puddle-look';

const frames = {
  appear: [0, 1, 2, 3],
  still: [4, 5, 6, 7, 8, 9],
  leave: [10, 11, 10, 11, 12, 13],
};
const seen = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) =>
    puddleFrame(frames, { ticks: from + index, duration: 240 }),
  );

it('aparece creciendo, y después burbujea', () => {
  expect(new Set(seen(0, 24))).toEqual(new Set(frames.appear));
  expect(new Set(seen(24, 240 - WARNING_TICKS))).toEqual(new Set(frames.still));
});

it('titila antes de apagarse, sin achicarse mientras lastima', () => {
  expect(new Set(seen(240 - WARNING_TICKS, 240))).toEqual(new Set([10, 11]));
});

it('cuando ya no lastima se achica y se va', () => {
  expect([0, 6, 12].map((ticks) => leavingFrame(frames, ticks))).toEqual([12, 13, null]);
});
