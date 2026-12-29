import { globSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SOUND_NAMES } from './pick-sounds';
import { soundSheet } from './sound-sheet';

const namesIn = (pattern: string) =>
  globSync(pattern, { cwd: 'audio' })
    .map((file) => file.replaceAll('\\', '/').replace(/^.*\/|\.\w+$/g, ''))
    .sort();

it('cada sonido tiene su archivo, y no sobra ninguno', () => {
  expect(namesIn('efectos/*')).toEqual([...SOUND_NAMES].sort());
});

it.each(SOUND_NAMES)('%s es un ogg', (name) => {
  expect(readFileSync(`audio/efectos/${name}.ogg`).toString('latin1', 0, 4)).toBe('OggS');
});

it('cada pack usado tiene su licencia, y es CC0', () => {
  const packs = [...new Set(Object.values(soundSheet).map(({ pack }) => pack))].sort();
  expect(namesIn('licencias/*.txt')).toEqual(packs);
  for (const pack of packs) {
    const license = readFileSync(`audio/licencias/${pack}.txt`, 'utf8');
    expect(license, pack).toMatch(/CC0 1\.0/);
    expect(license, pack).toMatch(/https:\/\/opengameart\.org\/content\//);
  }
});
