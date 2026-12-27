import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Dictionary } from '../../src/ui/text/dictionary.ts';
import { parseTexts } from '../../src/ui/text/parse-texts.ts';
import { readJson } from './read-content.ts';

/** Lee y valida los textos de todos los idiomas, en `content/textos/`. */
export function readTexts(directory: string): Record<string, Dictionary> {
  const files = readdirSync(join(directory, 'textos')).filter((file) => file.endsWith('.json'));
  return parseTexts(
    Object.fromEntries(files.map((file) => [file, readJson(directory, `textos/${file}`)])),
  );
}
