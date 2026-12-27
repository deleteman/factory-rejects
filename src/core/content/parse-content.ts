import type { z } from 'zod';
import { es } from 'zod/locales';
import { contentFiles, contentSchema, type GameContent } from './schemas.ts';

const spanishErrors = es().localeError;

function describeIssue(issue: z.core.$ZodIssue): string {
  const [part, ...fields] = issue.path;
  const { file } = contentFiles[part as keyof GameContent];
  const field = fields.length > 0 ? ` → ${fields.join('.')}` : '';
  return `content/${file}${field}: ${issue.message}`;
}

/** Valida los archivos de `content/`, ya leídos, y junta todos los errores en uno solo. */
export function parseContent(files: Readonly<Record<string, unknown>>): GameContent {
  const parts = Object.entries(contentFiles);
  const known = new Set<string>(parts.map(([, { file }]) => file));

  const missing = [...known].filter((file) => !(file in files));
  const unknown = Object.keys(files).filter((file) => !known.has(file));
  const present = parts.filter(([, { file }]) => file in files);

  const result = contentSchema.safeParse(
    Object.fromEntries(present.map(([part, { file }]) => [part, files[file]])),
    { error: spanishErrors },
  );
  const invalid = (result.error?.issues ?? []).filter(
    // Un archivo ausente ya se avisa como tal: no hace falta decir además que está mal.
    (issue) => present.some(([part]) => part === issue.path[0]),
  );

  const errors = [
    ...missing.map((file) => `content/${file}: falta el archivo`),
    ...unknown.map((file) => `content/${file}: no tiene un esquema`),
    ...invalid.map(describeIssue),
  ];
  if (!result.success || errors.length > 0) {
    throw new Error(`Contenido inválido:\n${errors.join('\n')}`);
  }
  return result.data;
}
