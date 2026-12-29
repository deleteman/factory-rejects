import rooms from 'virtual:salas';
import { parseContent } from '../../core/content/parse-content';
import { contentFiles, type GameContent } from '../../core/content/schemas';

const files = import.meta.glob<unknown>('/content/*.json', { eager: true, import: 'default' });

/** El contenido que viene con el juego, ya validado. */
export function loadContent(): GameContent {
  const { file } = contentFiles.room;
  const contents: Record<string, unknown> = { [file]: rooms[file] };
  for (const [path, data] of Object.entries(files)) contents[path.replace('/content/', '')] = data;
  return parseContent(contents);
}
