/** Aviso del servidor de desarrollo: se guardó, se agregó o se borró el archivo de un sprite. */
export const SPRITE_CHANGED = 'factory-rejects:sprite-changed';

export interface SpriteChange {
  /** Ruta dentro de `generados/` o `editados/`, como `personajes/jitters.png`. */
  path: string;
  /** Dónde está la versión que gana ahora. */
  url: string;
}
