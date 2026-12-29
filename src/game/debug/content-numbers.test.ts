import { expect, it } from 'vitest';
import { testContent as content } from '../../core/content/test-content';
import { contentNumbers, withNumber } from './content-numbers';

it('encuentra los números del contenido, sin los de la sala', () => {
  expect(contentNumbers(content)).toEqual([
    { path: 'players.runSpeed', value: 165 },
    { path: 'players.bodyRadius', value: 8 },
    { path: 'players.handHeight', value: 12 },
    { path: 'players.health', value: 100 },
    { path: 'players.hit.protection', value: 0.5 },
    { path: 'players.hit.push', value: 24 },
    { path: 'players.hit.clearRadius', value: 32 },
    { path: 'players.hit.clearPush', value: 40 },
    { path: 'players.restartDelay', value: 1.5 },
    { path: 'players.jump.airSpeed', value: 190 },
    { path: 'players.jump.duration', value: 0.45 },
    { path: 'players.jump.height', value: 36 },
    { path: 'players.jump.landingSpeed', value: 110 },
    { path: 'players.jump.landingDuration', value: 0.3 },
    { path: 'chassis.pistol.shots', value: 60 },
    { path: 'chassis.pistol.shotsPerSecond', value: 3 },
    { path: 'chassis.pistol.damageFactor', value: 1 },
    { path: 'chassis.pistol.muzzleDistance', value: 24 },
    { path: 'chassis.smg.shots', value: 200 },
    { path: 'chassis.smg.shotsPerSecond', value: 10 },
    { path: 'chassis.smg.damageFactor', value: 0.35 },
    { path: 'chassis.smg.muzzleDistance', value: 24 },
    { path: 'chassis.cannon.shots', value: 16 },
    { path: 'chassis.cannon.shotsPerSecond', value: 0.8 },
    { path: 'chassis.cannon.damageFactor', value: 4 },
    { path: 'chassis.cannon.muzzleDistance', value: 24 },
    { path: 'pieces.nail.speed', value: 600 },
    { path: 'pieces.nail.damage', value: 10 },
    { path: 'pieces.nail.radius', value: 3 },
    { path: 'pieces.saw.speed', value: 430 },
    { path: 'pieces.saw.damage', value: 10 },
    { path: 'pieces.saw.radius', value: 8 },
    { path: 'pieces.acid.speed', value: 520 },
    { path: 'pieces.acid.damage', value: 5 },
    { path: 'pieces.acid.radius', value: 5 },
    { path: 'pieces.acid.corrosion.damage', value: 5 },
    { path: 'pieces.acid.corrosion.duration', value: 3 },
    { path: 'pieces.lava.speed', value: 430 },
    { path: 'pieces.lava.damage', value: 20 },
    { path: 'pieces.lava.radius', value: 5 },
    { path: 'pieces.blast.damage', value: 15 },
    { path: 'pieces.blast.radius', value: 40 },
    { path: 'pieces.blast.push', value: 32 },
    { path: 'pieces.bounce.bounces', value: 3 },
    { path: 'pieces.magnet.homing.range', value: 160 },
    { path: 'pieces.magnet.homing.turn', value: 270 },
    { path: 'pieces.giant.damageFactor', value: 1.5 },
    { path: 'pieces.giant.sizeFactor', value: 1.75 },
    { path: 'pieces.giant.knockback', value: 12 },
    { path: 'pieces.double.copies', value: 2 },
    { path: 'chain.fan', value: 8 },
    { path: 'chain.hitTurn', value: 45 },
    { path: 'chain.weakNail.speed', value: 600 },
    { path: 'chain.weakNail.damage', value: 5 },
    { path: 'chain.weakNail.radius', value: 3 },
    { path: 'covers.health', value: 40 },
    { path: 'covers.explosive.damage', value: 40 },
    { path: 'covers.explosive.radius', value: 64 },
    { path: 'covers.explosive.push', value: 48 },
    { path: 'covers.explosive.fuse', value: 0.1 },
    { path: 'enemies.rat.health', value: 20 },
    { path: 'enemies.rat.damage', value: 10 },
    { path: 'enemies.rat.runSpeed', value: 120 },
    { path: 'enemies.rat.bodyRadius', value: 8 },
    { path: 'enemies.rat.body.width', value: 20 },
    { path: 'enemies.rat.body.height', value: 26 },
    { path: 'enemies.rat.hop.warning', value: 0.5 },
    { path: 'enemies.rat.hop.duration', value: 0.4 },
    { path: 'enemies.rat.hop.height', value: 30 },
    { path: 'enemies.groups.size', value: 0 },
    { path: 'enemies.groups.delay', value: 1.5 },
    { path: 'enemies.groups.spread', value: 24 },
  ]);
});

it('cambia uno solo, sin tocar el original', () => {
  const changed = withNumber(content, 'players.runSpeed', 200);
  expect(changed.players).toEqual({ ...content.players, runSpeed: 200 });
  expect(content.players.runSpeed).toBe(165);
});

it.each([-1, Number.NaN])('rechaza %d, igual que en el archivo', (value) => {
  expect(() => withNumber(content, 'players.runSpeed', value)).toThrow('players.runSpeed');
});
