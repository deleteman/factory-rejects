import { readdirSync } from 'node:fs';
import { parseContent } from '../../src/core/content/parse-content.ts';
import { contentFiles, type GameContent } from '../../src/core/content/schemas.ts';
import { readRooms } from '../tiled/read-rooms.ts';
import { readJson } from './read-json.ts';

/** Lee y valida el contenido del juego. Los textos tienen su propio lector. */
export function readContent(directory: string): GameContent {
  const names = readdirSync(directory).filter((file) => file.endsWith('.json'));
  const files = Object.fromEntries(names.map((file) => [file, readJson(directory, file)]));
  // Se validan todas las salas, aunque por ahora se juegue en una.
  const { file } = contentFiles.room;
  return parseContent({ ...files, [file]: readRooms(directory)[file] });
}
