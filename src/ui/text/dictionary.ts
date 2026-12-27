import { z } from 'zod';

const text = z.string().min(1);

const pluralSchema = z.strictObject({
  zero: text.optional(),
  one: text.optional(),
  two: text.optional(),
  few: text.optional(),
  many: text.optional(),
  other: text,
});

export const dictionarySchema = z.record(z.string(), z.union([text, pluralSchema]));

/** Los textos de un idioma. Un plural tiene una forma por cada caso de ese idioma. */
export type Dictionary = z.infer<typeof dictionarySchema>;
export type DictionaryEntry = Dictionary[string];

/** Los huecos de un texto se escriben `{nombre}`. */
export const PLACEHOLDER = /\{(\w+)\}/g;

export function formsOf(entry: DictionaryEntry): string[] {
  return typeof entry === 'string'
    ? [entry]
    : Object.values(entry).filter((form) => form !== undefined);
}
