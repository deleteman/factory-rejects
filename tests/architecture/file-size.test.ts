import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { expect, it } from 'vitest';

const MAX_LINES = 1000;
const IGNORED_DIRECTORIES = new Set(['node_modules', 'dist', 'coverage', '.git', 'refs']);
// En refs/ va material de consulta, que no es del juego. Los .ts y .js los controla ESLint. Los packs son de terceros y los mapas los escribe Tiled.
const CHECKED_EXTENSIONS = /\.(md|json|py|css|html)$/;
const EXTERNAL_FILES = /^(package-lock\.json|art\/packs\/.*|content\/salas\/.*)$/;

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return IGNORED_DIRECTORIES.has(entry.name) ? [] : listFiles(path);
    return [path.split(sep).join('/')];
  });
}

it(`ningún documento, dato o script pasa de ${MAX_LINES} líneas`, () => {
  const tooLong = listFiles('.')
    .filter((path) => CHECKED_EXTENSIONS.test(path) && !EXTERNAL_FILES.test(path))
    .filter((path) => readFileSync(path, 'utf8').trimEnd().split('\n').length > MAX_LINES);
  expect(tooLong).toEqual([]);
});
