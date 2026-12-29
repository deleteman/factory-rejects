import type { Dictionary } from './dictionary';

const EXTRA_LENGTH = 0.4;
// Con espacios, para que un cartel también pueda pasar de línea.
const FILLER = ' ~~~~';
const STRANGE_LETTERS: Readonly<Record<string, string>> = {
  ...{ a: 'å', e: 'ë', i: 'ï', o: 'ø', u: 'û', c: 'ç', n: 'ñ', s: 'š' },
  ...{ A: 'Å', E: 'Ë', I: 'Ï', O: 'Ø', U: 'Û', C: 'Ç', N: 'Ñ', S: 'Š' },
};

function disguise(text: string): string {
  // Los huecos quedan intactos: si no, no se llenarían.
  const letters = text.replace(/\{\w+\}|[a-z]/gi, (part) => STRANGE_LETTERS[part] ?? part);
  const filler = FILLER.repeat(text.length).slice(0, Math.ceil(text.length * EXTRA_LENGTH));
  return `[${letters}${filler}]`;
}

/**
 * Un idioma falso, más largo y con letras raras. Lo que se vea normal en pantalla está escrito en
 * el código, y si falta el corchete del final, el cartel cortó el texto.
 */
export function toTestLanguage(dictionary: Dictionary): Dictionary {
  return Object.fromEntries(
    Object.entries(dictionary).map(([key, entry]) => [
      key,
      typeof entry === 'string'
        ? disguise(entry)
        : { ...mapForms(entry), other: disguise(entry.other) },
    ]),
  );
}

function mapForms(forms: object): Record<string, string> {
  return Object.fromEntries(
    Object.entries(forms).map(([form, text]) => [form, disguise(String(text))]),
  );
}
