import type { Room } from '../../core/content/room-schema.ts';

/** El servidor de desarrollo avisa cada vez que se guarda un mapa o sus piezas en Tiled. */
export const ROOMS_CHANGED = 'factory-rejects:rooms-changed';

export type RoomsChanged =
  /** Las salas ya convertidas, por su ruta dentro de `content/`. */
  { rooms: Record<string, Room> } | { error: string };
