import { join, relative } from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { SPRITE_CHANGED, type SpriteChange } from '../../src/game/sprites/sprite-change.ts';
import { checkSprites, winningFile } from './check-sprites.ts';

// Los editores guardan en varios pasos: se espera a que el archivo esté completo.
const SAVE_DELAY_MS = 100;
const SPRITE_FILE = /^(?:generados|editados)\/(.+\.(?:png|json))$/;

/** En desarrollo, avisa al juego cuando cambia un sprite, para que lo recargue sin reiniciar. */
export function spritesPlugin(): Plugin {
  const pending = new Map<string, NodeJS.Timeout>();
  let directory: string;

  function warn(server: ViteDevServer): void {
    for (const error of checkSprites(directory)) server.config.logger.warn(`sprites/${error}`);
  }

  function announce(server: ViteDevServer, path: string): void {
    pending.delete(path);
    warn(server);
    const file = winningFile(directory, path);
    if (!file) return;
    const change: SpriteChange = { path, url: `/sprites/${file}?t=${Date.now()}` };
    server.environments.client.hot.send(SPRITE_CHANGED, change);
  }

  return {
    name: 'factory-rejects:sprites',
    apply: (_config, { command }) => command === 'serve' && !process.env.VITEST,
    configureServer(server) {
      directory = join(server.config.root, 'sprites');
      warn(server);
    },
    hotUpdate: {
      order: 'post',
      handler({ file, modules, server }) {
        const path = SPRITE_FILE.exec(relative(directory, file).replaceAll('\\', '/'))?.[1];
        if (path === undefined) return;
        // Se frena la recarga de la página, pero si se aprieta F5 tiene que leer lo nuevo.
        for (const module of modules) this.environment.moduleGraph.invalidateModule(module);
        if (this.environment.name === 'client') {
          clearTimeout(pending.get(path));
          pending.set(
            path,
            setTimeout(() => {
              announce(server, path);
            }, SAVE_DELAY_MS),
          );
        }
        return [];
      },
    },
  };
}
