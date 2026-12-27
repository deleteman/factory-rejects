import { join } from 'node:path';
import type { Plugin } from 'vite';
import {
  REPLAY_SAVED,
  SAVE_REPLAY,
  type ReplaySaved,
} from '../../src/game/debug/replay-messages.ts';
import type * as SaveReplay from './save-replay.ts';

const DIRECTORY = 'tests/replays';

/** En desarrollo, guarda en `tests/replays/` las partidas que manda el panel de depuración. */
export function replaysPlugin(): Plugin {
  return {
    name: 'factory-rejects:replays',
    apply: (_config, { command }) => command === 'serve' && !process.env.VITEST,
    configureServer(server) {
      async function save(data: unknown): Promise<ReplaySaved> {
        try {
          // Se carga al guardar y no arriba, para repetir con el núcleo de ahora y no con el que
          // había cuando arrancó el servidor.
          const module = await server.ssrLoadModule('/tools/replays/save-replay.ts');
          const { saveReplay } = module as typeof SaveReplay;
          const { name, ...result } = saveReplay(
            join(server.config.root, DIRECTORY),
            data,
            new Date(),
          );
          return { file: `${DIRECTORY}/${name}`, ...result };
        } catch (error) {
          return { error: error instanceof Error ? error.message : String(error) };
        }
      }

      server.environments.client.hot.on(SAVE_REPLAY, (data: unknown, client) => {
        void save(data).then((saved) => {
          client.send(REPLAY_SAVED, saved);
        });
      });
    },
  };
}
