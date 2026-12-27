import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { isTiledFile, readRoomsChange } from './rooms-change';

const ROOM = 'salas/sala-1.tmj';
let root: string;
let directory: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'rooms-'));
  directory = join(root, 'content');
  cpSync('content', directory, { recursive: true });
  const scenery = join('sprites', 'generados', 'escenario');
  cpSync(scenery, join(root, scenery), { recursive: true });
});

afterEach(() => {
  rmSync(root, { recursive: true, maxRetries: 5, retryDelay: 100 });
});

it('un mapa válido manda la sala ya convertida', () => {
  expect(readRoomsChange(directory)).toHaveProperty(['rooms', ROOM, 'width'], 1024);
});

it('un mapa roto manda el error, sin frenar el servidor', () => {
  const map = readFileSync(join(directory, ROOM), 'utf8');
  writeFileSync(join(directory, ROOM), map.replace('"coberturas"', '"cajas"'));
  expect(readRoomsChange(directory)).toMatchObject({
    error: expect.stringMatching(/content\/salas\/sala-1\.tmj.*capa cajas/) as string,
  });
});

it.each([
  ['salas/sala-1.tmj', true],
  ['salas\\piezas\\paredes.tsj', true],
  ['salas/salas.tiled-project', false],
  ['jugadores.json', false],
  ['../sprites/salas/x.tmj', false],
])('%s: ¿es de Tiled? %s', (path, expected) => {
  expect(isTiledFile(path)).toBe(expected);
});
