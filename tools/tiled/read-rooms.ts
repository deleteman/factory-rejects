import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import type { Room } from '../../src/core/content/room-schema.ts';
import { readJson } from '../content/read-json.ts';
import { convertRoom } from './convert-room.ts';
import { mapSchema, tilesetSchema } from './tiled-schema.ts';

const ROOMS = 'salas';

function checkImages(tileset: unknown, folder: string): void {
  for (const { image } of tilesetSchema.parse(tileset).tiles) {
    if (!existsSync(resolve(folder, image))) throw new Error(`no existe la imagen ${image}`);
  }
}

function readRoom(directory: string, file: string): Room {
  const map = readJson(directory, file);
  try {
    const sources = mapSchema.safeParse(map).data?.tilesets ?? [];
    const tilesets = sources.map(({ source }) => {
      const path = resolve(directory, ROOMS, source);
      const tileset = readJson(directory, relative(directory, path));
      checkImages(tileset, resolve(path, '..'));
      return [source, tileset] as const;
    });
    return convertRoom(map, Object.fromEntries(tilesets));
  } catch (cause) {
    const errors = (cause instanceof Error ? cause.message : String(cause)).split('\n');
    const lines = errors.map((error) => `content/${file} → ${error}`);
    throw new Error(`Sala inválida:\n${lines.join('\n')}`, { cause });
  }
}

/** Lee y convierte todos los mapas de `content/salas/`, por su ruta dentro de `content/`. */
export function readRooms(directory: string): Record<string, Room> {
  const files = readdirSync(join(directory, ROOMS)).filter((file) => file.endsWith('.tmj'));
  return Object.fromEntries(
    files.map((name) => [`${ROOMS}/${name}`, readRoom(directory, `${ROOMS}/${name}`)]),
  );
}
