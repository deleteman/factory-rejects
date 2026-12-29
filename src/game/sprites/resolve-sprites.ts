const SPRITE_FILE = /^\/sprites\/(generados|editados)\/(.+)$/;

/** Elige qué versión de cada sprite se usa: si hay una retocada a mano, gana. */
export function resolveSprites<T>(files: Readonly<Record<string, T>>): Map<string, T> {
  const generated = new Map<string, T>();
  const edited = new Map<string, T>();
  for (const [file, value] of Object.entries(files)) {
    const [, folder, path] = SPRITE_FILE.exec(file) ?? [];
    if (path) (folder === 'editados' ? edited : generated).set(path, value);
  }
  return new Map([...generated, ...edited]);
}
