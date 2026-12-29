import type { RoomsChanged } from '../../src/game/debug/room-messages.ts';
import { readRooms } from './read-rooms.ts';

const TILED_FILE = /^salas\/.+\.(?:tmj|tsj)$/;

/** Si un archivo, por su ruta dentro de `content/`, es un mapa o sus piezas. */
export function isTiledFile(path: string): boolean {
  return TILED_FILE.test(path.replaceAll('\\', '/'));
}

/** Lo que se le manda al juego al guardar: las salas nuevas, o por qué no se pueden usar. */
export function readRoomsChange(directory: string): RoomsChanged {
  try {
    return { rooms: readRooms(directory) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}
