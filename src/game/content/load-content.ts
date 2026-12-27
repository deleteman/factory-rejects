import { parseContent } from '../../core/content/parse-content';
import type { GameContent } from '../../core/content/schemas';

const files = import.meta.glob('/content/*.json', { eager: true, import: 'default' });

/** El contenido que viene con el juego, ya validado. */
export function loadContent(): GameContent {
  return parseContent(
    Object.fromEntries(
      Object.entries(files).map(([path, data]) => [path.replace('/content/', ''), data]),
    ),
  );
}
