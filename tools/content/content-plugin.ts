import { join } from 'node:path';
import type { Plugin } from 'vite';
import { readContent } from './read-content.ts';
import { readTexts } from './read-texts.ts';

/** Frena el build, o el arranque de `npm run dev`, si hay un dato inválido en `content/`. */
export function contentPlugin(): Plugin {
  let directory: string;
  return {
    name: 'factory-rejects:content',
    // Las pruebas validan por su cuenta, y con sus propios datos inválidos.
    apply: () => !process.env.VITEST,
    configResolved(config) {
      directory = join(config.root, 'content');
    },
    buildStart() {
      readContent(directory);
      readTexts(directory);
    },
  };
}
