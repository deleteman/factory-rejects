import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkSprites } from './check-sprites';

const sheet = { ancho: 8, alto: 10, columnas: 4 };
let directory: string;

function write(path: string, data: string | Buffer): void {
  const file = join(directory, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}

/** Alcanza con el encabezado, que es donde un PNG dice cuánto mide. */
function png(width: number, height: number): Buffer {
  const header = Buffer.alloc(24);
  header.write('\x89PNG\r\n\x1a\n', 'latin1');
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  return header;
}

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'sprites-'));
  write('generados/armas/smg.png', png(32, 20));
  write('generados/armas/smg.json', JSON.stringify(sheet));
});

afterEach(() => {
  rmSync(directory, { recursive: true, maxRetries: 5, retryDelay: 100 });
});

it('los sprites del juego están completos y miden lo que tienen que medir', () => {
  expect(checkSprites('sprites')).toEqual([]);
});

describe('retoques', () => {
  it('un retoque del mismo tamaño está bien', () => {
    write('editados/armas/smg.png', png(32, 20));
    expect(checkSprites(directory)).toEqual([]);
  });

  it('avisa si el retoque cambió de tamaño', () => {
    write('editados/armas/smg.png', png(33, 20));
    expect(checkSprites(directory)).toEqual([
      'editados/armas/smg.png: mide 33 × 20 y el original 32 × 20',
    ]);
  });

  it('puede cambiar de tamaño si su JSON también se retocó', () => {
    write('editados/armas/smg.png', png(64, 20));
    write('editados/armas/smg.json', JSON.stringify({ ...sheet, ancho: 16 }));
    expect(checkSprites(directory)).toEqual([]);
  });

  it('avisa si el nombre no coincide con ningún original', () => {
    write('editados/armas/smgg.png', png(32, 20));
    expect(checkSprites(directory)).toEqual([
      'editados/armas/smgg.png: no hay un original con ese nombre en generados/',
    ]);
  });

  it('avisa si el archivo no es un PNG', () => {
    write('editados/armas/smg.png', 'esto no es una imagen, aunque el nombre lo diga');
    expect(checkSprites(directory)).toEqual(['editados/armas/smg.png: no es un PNG']);
  });
});

describe('hojas', () => {
  it('avisa si falta el PNG de una hoja', () => {
    write('generados/armas/cannon.json', JSON.stringify(sheet));
    expect(checkSprites(directory)).toEqual(['generados/armas/cannon.json: falta su PNG']);
  });

  it('avisa si falta la capa de brazos', () => {
    write('generados/armas/smg.json', JSON.stringify({ ...sheet, brazos: 'smg_brazos.png' }));
    expect(checkSprites(directory)).toEqual([
      'generados/armas/smg.json: falta la capa smg_brazos.png',
    ]);
  });

  it('avisa si el PNG no coincide con las celdas del JSON', () => {
    write('generados/armas/smg.json', JSON.stringify({ ...sheet, columnas: 5 }));
    expect(checkSprites(directory)).toEqual([
      'generados/armas/smg.png: mide 32 × 20 y no entran 5 columnas de 8 × 10',
    ]);
  });

  it('avisa si el JSON está mal escrito', () => {
    write('generados/armas/smg.json', '{ "ancho": 8,');
    expect(checkSprites(directory)).toEqual(['generados/armas/smg.json: no es un JSON válido']);
  });
});
