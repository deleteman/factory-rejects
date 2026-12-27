import { expect, it } from 'vitest';
import { resolveSprites } from './resolve-sprites';

it('usa la versión generada si no hay un retoque', () => {
  const files = { '/sprites/generados/personajes/jitters.png': 'generada' };
  expect(resolveSprites(files).get('personajes/jitters.png')).toBe('generada');
});

it.each([
  ['primero', ['editados', 'generados']],
  ['después', ['generados', 'editados']],
])('la versión editada gana, aunque aparezca %s', (_name, folders) => {
  const files = Object.fromEntries(
    folders.map((folder) => [`/sprites/${folder}/personajes/jitters.png`, folder]),
  );
  expect(resolveSprites(files).get('personajes/jitters.png')).toBe('editados');
});

it('un retoque no afecta a los demás sprites', () => {
  const sprites = resolveSprites({
    '/sprites/generados/armas/smg.png': 'generada',
    '/sprites/editados/armas/pistol.png': 'editada',
  });
  expect(sprites.get('armas/smg.png')).toBe('generada');
});
