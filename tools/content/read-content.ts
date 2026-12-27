import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseContent } from '../../src/core/content/parse-content.ts';
import type { GameContent } from '../../src/core/content/schemas.ts';

export function readJson(directory: string, file: string): unknown {
  try {
    return JSON.parse(readFileSync(join(directory, file), 'utf8'));
  } catch (cause) {
    throw new Error(`content/${file}: no es un JSON válido. ${String(cause)}`, { cause });
  }
}

/** Lee y valida los archivos sueltos de `content/`. Las subcarpetas tienen su propio lector. */
export function readContent(directory: string): GameContent {
  const files = readdirSync(directory).filter((file) => file.endsWith('.json'));
  return parseContent(Object.fromEntries(files.map((file) => [file, readJson(directory, file)])));
}
