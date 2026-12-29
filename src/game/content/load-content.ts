import rooms from 'virtual:salas';
import { parseContent } from '../../core/content/parse-content';
import { roomSchema, type Room } from '../../core/content/room-schema';
import { contentFiles, type GameContent } from '../../core/content/schemas';

const files = import.meta.glob<unknown>('/content/*.json', { eager: true, import: 'default' });

/** Todas las salas, por su ruta dentro de `content/`, para elegir una en el panel. */
export function loadRooms(): Record<string, Room> {
  return Object.fromEntries(
    Object.entries(rooms).map(([file, room]) => [file, roomSchema.parse(room)]),
  );
}

/** El contenido que viene con el juego, ya validado. */
export function loadContent(): GameContent {
  const { file } = contentFiles.room;
  const contents: Record<string, unknown> = { [file]: rooms[file] };
  for (const [path, data] of Object.entries(files)) contents[path.replace('/content/', '')] = data;
  return parseContent(contents);
}
