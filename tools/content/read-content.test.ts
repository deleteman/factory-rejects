import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { readContent } from './read-content';
import { readTexts } from './read-texts';

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'content-'));
  cpSync('content', directory, { recursive: true });
});

afterEach(() => {
  rmSync(directory, { recursive: true });
});

it('lee y valida los archivos de la carpeta', () => {
  expect(readContent(directory).players.runSpeed).toBe(165);
});

it('un dato inválido en el disco nombra el archivo y el campo', () => {
  writeFileSync(join(directory, 'jugadores.json'), '{ "runSpeed": "rápido", "bodyRadius": 8 }');
  expect(() => readContent(directory)).toThrow(/content\/jugadores\.json.*runSpeed/);
});

it('un JSON mal escrito nombra el archivo', () => {
  writeFileSync(join(directory, 'jugadores.json'), '{ "runSpeed": 165,');
  expect(() => readContent(directory)).toThrow('content/jugadores.json: no es un JSON válido');
});

it('un texto sin traducir en el disco nombra el archivo y la clave', () => {
  expect(Object.keys(readTexts(directory))).toEqual(['en', 'es']);
  writeFileSync(join(directory, 'textos', 'en.json'), '{}');
  expect(() => readTexts(directory)).toThrow(/content\/textos\/en\.json.*join\.prompt/);
});
