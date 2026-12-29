import { expect, it } from 'vitest';
import { ambience, ambienceSchema, surfaceTint, torchColor } from './ambience';

const bright = {
  light: 1,
  tints: {
    floor: [1, 0.6, 0.2],
    platforms: [1, 1, 1],
    walls: [0, 0, 1],
    objects: [1, 1, 1],
  },
  torch: [255, 160, 70],
} satisfies typeof ambience;

it('cada parte de la sala tiene su tinte', () => {
  expect(surfaceTint(bright, 'floor')).toBe(0xff9933);
  expect(surfaceTint(bright, 'walls')).toBe(0x0000ff);
  expect(torchColor(bright)).toBe(0xffa046);
});

it('con menos luz, todo se oscurece parejo', () => {
  expect(surfaceTint({ ...bright, light: 0.2 }, 'platforms')).toBe(0x333333);
  expect(surfaceTint({ ...bright, light: 0 }, 'floor')).toBe(0);
});

it('un tinte fuera de rango no se acepta', () => {
  const wrong = { ...bright, tints: { ...bright.tints, floor: [1.2, 1, 1] } };
  expect(ambienceSchema.safeParse(wrong).success).toBe(false);
});

it('en The Scrapheap el piso es más oscuro que lo que tiene encima', () => {
  const [floor] = ambience.tints.floor;
  expect(floor).toBeLessThan(ambience.tints.platforms[0]);
  expect(floor).toBeLessThan(ambience.tints.objects[0]);
});
