import { globSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { ROOMS_CHANGED } from '../../src/game/debug/room-messages.ts';
import { readRooms } from './read-rooms.ts';
import { isTiledFile, readRoomsChange } from './rooms-change.ts';

const MODULE = 'virtual:salas';
const RESOLVED = `\0${MODULE}`;
// Guardar puede tocar varios archivos seguidos: se espera a que estén completos.
const SAVE_DELAY_MS = 100;

/**
 * Le da al juego las salas ya convertidas: los archivos de Tiled no salen de acá.
 * En desarrollo las vuelve a mandar al guardar, para que la partida siga sin recargar la página.
 */
export function roomsPlugin(): Plugin {
  let directory: string;
  let pending: NodeJS.Timeout | undefined;

  function announce(server: ViteDevServer): void {
    const change = readRoomsChange(directory);
    if ('error' in change) server.config.logger.error(change.error);
    server.environments.client.hot.send(ROOMS_CHANGED, change);
  }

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
    hotUpdate: {
      order: 'post',
      handler({ file, modules, server }) {
        if (!isTiledFile(relative(directory, file))) return;
        // Se frena la recarga de la página, pero si se aprieta F5 tiene que leer lo nuevo.
        for (const module of modules) this.environment.moduleGraph.invalidateModule(module);
        if (this.environment.name === 'client') {
          clearTimeout(pending);
          pending = setTimeout(() => {
            announce(server);
          }, SAVE_DELAY_MS);
        }
        return [];
      },
    },
  };
}
