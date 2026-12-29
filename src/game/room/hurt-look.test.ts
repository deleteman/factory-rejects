import { expect, it } from 'vitest';
import { healTint, hurtLook, scaldTint } from './hurt-look';

it('entero se ve normal', () => {
  const normal = { flash: false, alpha: 1, fallen: 0 };
  expect(hurtLook({ health: 100, safeTicks: 0 }, Infinity)).toEqual(normal);
});

it('primero destella y después parpadea, hasta que lo pueden volver a lastimar', () => {
  const looks = Array.from({ length: 30 }, (_look, tick) =>
    hurtLook({ health: 90, safeTicks: 30 - tick }, tick),
  );
  expect(looks.map(({ flash }) => flash).lastIndexOf(true)).toBe(3);
  expect(new Set(looks.slice(4).map(({ alpha }) => alpha)).size).toBe(2);
  expect(hurtLook({ health: 90, safeTicks: 0 }, 30).alpha).toBe(1);
});

it('sin vida se acuesta de a poco, y no parpadea', () => {
  expect(hurtLook({ health: 0, safeTicks: 25 }, 5)).toMatchObject({ alpha: 1, fallen: 0.5 });
  expect(hurtLook({ health: 0, safeTicks: 0 }, 60).fallen).toBe(1);
});

it('quien pisa un charco se tiñe con su color, y deja de hacerlo apenas sale', () => {
  const seen = (kind: string, from: number) =>
    new Set(
      Array.from({ length: 60 }, (_, tick) => scaldTint({ kind, at: from + tick }, from + tick)),
    );
  expect(seen('acid', 0).size).toBe(2);
  expect(seen('acid', 0)).not.toEqual(seen('lava', 0));
  expect(scaldTint({ kind: 'lava', at: 0 }, 12)).toBeNull();
});

it('al curarse titila en verde un momento, y se le va', () => {
  const tints = Array.from({ length: 60 }, (_, ticks) => healTint(ticks));
  expect(tints[0]).not.toBeNull();
  expect(tints.slice(0, 24)).toContain(null);
  expect(tints.slice(24).every((tint) => tint === null)).toBe(true);
});
