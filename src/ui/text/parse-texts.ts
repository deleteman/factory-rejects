import { spanishErrors } from '../../core/content/spanish-errors.ts';
import {
  dictionarySchema,
  formsOf,
  PLACEHOLDER,
  type Dictionary,
  type DictionaryEntry,
} from './dictionary.ts';

// El juego se escribe en español: contra ese archivo se comparan los demás.
const REFERENCE = 'es';
// Alcanza para ver todas las formas que usa un idioma. No se pide la de los millones en español
// (“un millón de…”), que el juego no usa: si apareciera, se muestra la forma general.
const COUNTS_TO_TRY = 200;

function isLanguage(code: string): boolean {
  try {
    return Intl.PluralRules.supportedLocalesOf(code).length > 0;
  } catch {
    return false;
  }
}

function pluralErrors(language: string, entry: DictionaryEntry): string[] {
  if (typeof entry === 'string') return [];
  const rules = new Intl.PluralRules(language);
  const needed = new Set(Array.from({ length: COUNTS_TO_TRY }, (_, count) => rules.select(count)));
  return [...needed]
    .filter((form) => entry[form] === undefined)
    .map((form) => `falta la forma "${form}" del plural`);
}

function placeholdersOf(entry: DictionaryEntry): Set<string> {
  return new Set(formsOf(entry).flatMap((form) => form.match(PLACEHOLDER) ?? []));
}

function translationErrors(entry: DictionaryEntry, reference: DictionaryEntry): string[] {
  if (typeof entry !== typeof reference) {
    return ['en un idioma es un plural y en el otro un texto suelto'];
  }
  const [own, expected] = [placeholdersOf(entry), placeholdersOf(reference)];
  return [
    ...[...expected]
      .filter((name) => !own.has(name))
      .map((name) => `falta ${name}, que está en español`),
    ...[...own]
      .filter((name) => !expected.has(name))
      .map((name) => `sobra ${name}, que no está en español`),
  ];
}

function languageErrors(language: string, texts: Dictionary, reference: Dictionary): string[] {
  const missing = Object.keys(reference).filter((key) => !(key in texts));
  return [
    ...missing.map((key) => `${key}: falta traducir`),
    ...Object.entries(texts).flatMap(([key, entry]) => {
      const original = reference[key];
      const errors =
        original === undefined
          ? [`no está en ${REFERENCE}.json`]
          : [...pluralErrors(language, entry), ...translationErrors(entry, original)];
      return errors.map((error) => `${key}: ${error}`);
    }),
  ];
}

/** Valida los archivos de `content/textos/`, ya leídos. Devuelve los textos de cada idioma. */
export function parseTexts(files: Readonly<Record<string, unknown>>): Record<string, Dictionary> {
  const errors: string[] = [];
  const languages: Record<string, Dictionary> = {};
  for (const [file, data] of Object.entries(files)) {
    const language = file.replace('.json', '');
    const result = dictionarySchema.safeParse(data, { error: spanishErrors });
    if (!isLanguage(language)) errors.push(`${file}: el nombre no es un código de idioma`);
    else if (result.success) languages[language] = result.data;
    else {
      errors.push(...result.error.issues.map((i) => `${file} → ${i.path.join('.')}: ${i.message}`));
    }
  }

  const reference = languages[REFERENCE];
  if (!(`${REFERENCE}.json` in files)) errors.push(`${REFERENCE}.json: falta el archivo`);
  if (reference) {
    for (const [language, texts] of Object.entries(languages)) {
      const found = languageErrors(language, texts, reference);
      errors.push(...found.map((error) => `${language}.json → ${error}`));
    }
  }
  if (errors.length > 0) {
    throw new Error(
      `Textos inválidos:\n${errors.map((error) => `content/textos/${error}`).join('\n')}`,
    );
  }
  return languages;
}
