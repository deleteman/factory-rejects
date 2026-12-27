import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const PNG_SIGNATURE = '\x89PNG\r\n\x1a\n';

interface Size {
  width: number;
  height: number;
}

function listFiles(directory: string, extension: string): string[] {
  return globSync(`**/*.${extension}`, { cwd: directory })
    .map((file) => file.replaceAll('\\', '/'))
    .sort();
}

/** Lee el tamaño del encabezado, o `null` si no es un PNG. */
function readPngSize(file: string): Size | null {
  const data = readFileSync(file);
  if (data.length < 24 || data.toString('latin1', 0, 8) !== PNG_SIGNATURE) return null;
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

/** La versión que usa el juego: `editados/` si existe, y si no `generados/`. */
export function winningFile(directory: string, path: string): string | null {
  const candidates = [`editados/${path}`, `generados/${path}`];
  return candidates.find((file) => existsSync(join(directory, file))) ?? null;
}

function checkEdited(directory: string, path: string): string[] {
  const file = `editados/${path}`;
  const original = join(directory, 'generados', path);
  if (!existsSync(original)) {
    return [`${file}: no hay un original con ese nombre en generados/`];
  }
  const size = readPngSize(join(directory, file));
  if (!size) return [`${file}: no es un PNG`];

  // Con su propio JSON puede medir otra cosa: ahí lo controla checkSheet.
  const hasOwnSheet = existsSync(join(directory, file.replace(/\.png$/, '.json')));
  const expected = readPngSize(original);
  if (hasOwnSheet || !expected) return [];
  if (size.width === expected.width && size.height === expected.height) return [];
  return [
    `${file}: mide ${size.width} × ${size.height} y el original ${expected.width} × ${expected.height}`,
  ];
}

function checkSheet(directory: string, path: string): string[] {
  const file = winningFile(directory, path);
  if (!file) return [];
  let sheet: { ancho?: number; alto?: number; columnas?: number; brazos?: string };
  try {
    sheet = JSON.parse(readFileSync(join(directory, file), 'utf8')) as typeof sheet;
  } catch {
    return [`${file}: no es un JSON válido`];
  }
  const { ancho, alto, columnas, brazos } = sheet;
  // Hay datos que no describen una hoja, como los colores de los jugadores.
  if (!ancho || !alto || !columnas) return [];

  const errors: string[] = [];
  if (brazos && !winningFile(directory, join(dirname(path), brazos))) {
    errors.push(`${file}: falta la capa ${brazos}`);
  }
  const image = winningFile(directory, path.replace(/\.json$/, '.png'));
  if (!image) return [...errors, `${file}: falta su PNG`];
  const size = readPngSize(join(directory, image));
  if (size && (size.width !== columnas * ancho || size.height % alto !== 0)) {
    errors.push(
      `${image}: mide ${size.width} × ${size.height} y no entran ${columnas} columnas de ${ancho} × ${alto}`,
    );
  }
  return errors;
}

/** Revisa que no falte ningún PNG y que los retoques conserven el tamaño. */
export function checkSprites(directory: string): string[] {
  const edited = listFiles(join(directory, 'editados'), 'png').flatMap((path) =>
    checkEdited(directory, path),
  );
  if (edited.length > 0) return edited;
  const sheets = new Set(
    ['generados', 'editados'].flatMap((folder) => listFiles(join(directory, folder), 'json')),
  );
  return [...sheets].flatMap((path) => checkSheet(directory, path));
}
