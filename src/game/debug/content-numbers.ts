import { contentSchema, type GameContent } from '../../core/content/schemas';
import { spanishErrors } from '../../core/content/spanish-errors';

export interface ContentNumber {
  /** Los campos para llegar, separados por puntos: `players.runSpeed`. */
  path: string;
  value: number;
}

/**
 * Los números del contenido. Uno nuevo en `content/` aparece solo en el panel.
 * Los de la sala no: se cambian en Tiled.
 */
export function contentNumbers(content: GameContent): ContentNumber[] {
  return numbersIn({ ...content, room: undefined });
}

function numbersIn(data: object, parent = ''): ContentNumber[] {
  return Object.entries(data).flatMap(([field, value]: [string, unknown]) => {
    const path = parent + field;
    if (typeof value === 'number') return [{ path, value }];
    return typeof value === 'object' && value !== null ? numbersIn(value, `${path}.`) : [];
  });
}

function replaceNumber(data: object, [field, ...rest]: string[], value: number): object {
  return Object.fromEntries(
    Object.entries(data).map(([key, current]: [string, unknown]) => {
      if (key !== field) return [key, current];
      return [key, rest.length === 0 ? value : replaceNumber(current as object, rest, value)];
    }),
  );
}

/** Una copia del contenido con ese número cambiado. Falla si `content/` tampoco lo aceptaría. */
export function withNumber(content: GameContent, path: string, value: number): GameContent {
  const changed = replaceNumber(content, path.split('.'), value);
  const result = contentSchema.safeParse(changed, { error: spanishErrors });
  if (result.success) return result.data;
  throw new Error(result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'));
}
