import type spanish from '../../../content/textos/es.json';
import { PLACEHOLDER, type Dictionary } from './dictionary';

type SpanishTexts = typeof spanish;
export type TextKey = keyof SpanishTexts;

type Values = Record<string, string | number>;
/** Un plural no se puede pedir sin decir cuántos son. */
type ValuesOf<Key extends TextKey> = SpanishTexts[Key] extends string
  ? [values?: Values]
  : [values: Values & { count: number }];

export interface Texts {
  number: (value: number) => string;
  text: <Key extends TextKey>(key: Key, ...values: ValuesOf<Key>) => string;
}

/** Los textos y los números en un idioma. */
export function createTexts(language: string, dictionary: Dictionary): Texts {
  // Sin 'always', el español deja 1180 sin separar: solo agrupa desde 10.000.
  const numbers = new Intl.NumberFormat(language, { useGrouping: 'always' });
  const plurals = new Intl.PluralRules(language);

  function templateOf(key: TextKey, values: Values): string {
    const entry = dictionary[key];
    // Mejor una clave a la vista que una partida cortada por un texto.
    if (entry === undefined || typeof entry === 'string') return entry ?? key;
    return entry[plurals.select(Number(values.count))] ?? entry.other;
  }

  return {
    number: (value) => numbers.format(value),
    text: (key, ...[values = {}]) =>
      templateOf(key, values).replace(PLACEHOLDER, (placeholder, name: string) => {
        const value = values[name];
        return typeof value === 'number' ? numbers.format(value) : (value ?? placeholder);
      }),
  };
}
