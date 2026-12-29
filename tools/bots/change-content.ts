import type { GameContent } from '../../src/core/content/schemas';

/**
 * Prueba un número sin tocar los archivos: `enemies.kinds.rat.runSpeed=110`, con el mismo nombre que
 * en el panel de depuración.
 */
export function changeContent(content: GameContent, change: string): GameContent {
  const [path = '', text = ''] = change.split('=');
  const value = Number(text);
  const names = path.split('.');
  const last = names.pop() ?? '';
  const changed = structuredClone(content);
  let part: unknown = changed;
  for (const name of names) part = (part as Record<string, unknown> | undefined)?.[name];
  const holder = part as Record<string, unknown> | undefined;
  if (text === '' || Number.isNaN(value) || typeof holder?.[last] !== 'number') {
    throw new Error(`No se puede cambiar “${change}”: tiene que ser un número que ya exista`);
  }
  holder[last] = value;
  return changed;
}
