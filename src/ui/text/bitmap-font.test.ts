import { describe, expect, it } from 'vitest';
import english from '../../../content/textos/en.json';
import spanish from '../../../content/textos/es.json';
import large from '../../../sprites/generados/letras/grande.json';
import small from '../../../sprites/generados/letras/chica.json';
import { bitmapFont, fontSheetSchema } from './bitmap-font';
import { formsOf, type Dictionary } from './dictionary';
import { toTestLanguage } from './test-language';

const SPANISH_LETTERS = 'ÁÉÍÓÚÜÑáéíóúüñ¡!¿?“”';
const dictionaries: Record<string, Dictionary> = {
  es: spanish,
  en: english,
  prueba: toTestLanguage(spanish),
};

const missing = (letters: string, text: string) =>
  [...new Set(text)].filter((letter) => !letters.includes(letter));

describe.each([
  ['chica', small],
  ['grande', large],
])('letras/%s', (_name, sheet) => {
  it('tiene los acentos, la ñ y los signos de apertura', () => {
    expect(missing(sheet.letras, SPANISH_LETTERS)).toEqual([]);
  });

  it.each(Object.entries(dictionaries))('puede escribir todos los textos: %s', (_id, texts) => {
    expect(missing(sheet.letras, Object.values(texts).flatMap(formsOf).join(''))).toEqual([]);
  });

  it.each(['es', 'en'])('puede escribir los números: %s', (language) => {
    const number = new Intl.NumberFormat(language).format(-1234567.89);
    expect(missing(sheet.letras, `${number}%/+`)).toEqual([]);
  });

  it('cada letra tiene su avance', () => {
    expect(sheet.avances).toHaveLength(Array.from(sheet.letras).length);
  });
});

describe('bitmapFont', () => {
  const sheet = fontSheetSchema.parse({
    ...{ ancho: 10, alto: 20, columnas: 2, ancla: [1, 3], cuerpo: 16 },
    ...{ letras: 'añb', avances: [6, 7, 5] },
  });

  it('busca cada letra en su celda, y la corre para que el borde quede afuera', () => {
    const font = bitmapFont('letras/x', sheet, { width: 20, height: 40 });
    expect(font).toMatchObject({ size: 16, lineHeight: 20 });
    expect(font.chars['ñ'.charCodeAt(0)]).toMatchObject({
      ...{ x: 10, y: 0, xOffset: -1, yOffset: -3, xAdvance: 7 },
      ...{ u0: 0.5, u1: 1, v0: 1, v1: 0.5 },
    });
    expect(font.chars['b'.charCodeAt(0)]).toMatchObject({ x: 0, y: 20, v0: 0.5, v1: 0 });
  });

  it('avisa si las letras y los avances no coinciden', () => {
    expect(() =>
      bitmapFont('letras/x', { ...sheet, avances: [6] }, { width: 20, height: 40 }),
    ).toThrow('letras/x.json: hay 3 letras y 1 avances');
  });
});
