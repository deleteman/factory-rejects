import { globSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { readRooms } from './read-rooms.ts';

const MODULE = 'virtual:salas';
const RESOLVED = `\0${MODULE}`;

/** Le da al juego las salas ya convertidas: los archivos de Tiled no salen de acá. */
export function roomsPlugin(): Plugin {
  let directory: string;
  return {
    name: 'factory-rejects:rooms',
    configResolved(config) {
      directory = join(config.root, 'content');
    },
    resolveId: (id) => (id === MODULE ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return;
      for (const file of globSync('salas/**/*.{tmj,tsj}', { cwd: directory })) {
        this.addWatchFile(join(directory, file));
      }
      return `export default ${JSON.stringify(readRooms(directory))};`;
    },
  };
}
