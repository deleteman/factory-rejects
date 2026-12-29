import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function readJson(directory: string, file: string): unknown {
  try {
    return JSON.parse(readFileSync(join(directory, file), 'utf8'));
  } catch (cause) {
    throw new Error(`content/${file}: no es un JSON válido. ${String(cause)}`, { cause });
  }
}
