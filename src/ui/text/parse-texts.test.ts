import { describe, expect, it } from 'vitest';
import en from '../../../content/textos/en.json';
import es from '../../../content/textos/es.json';
import { parseTexts } from './parse-texts';

const files = { 'es.json': es, 'en.json': en };
const without = (key: string, texts: object) =>
  Object.fromEntries(Object.entries(texts).filter(([name]) => name !== key));

describe('archivos de textos', () => {
  it('español e inglés tienen las mismas claves', () => {
    const { es: spanish, en: english } = parseTexts(files);
    expect(Object.keys(english ?? {}).sort()).toEqual(Object.keys(spanish ?? {}).sort());
  });

  it('sumar un idioma es agregar un archivo', () => {
    expect(Object.keys(parseTexts({ ...files, 'it.json': en }))).toContain('it');
  });
});

describe('un texto inválido nombra el archivo y la clave', () => {
  const plural = (forms: object) => ({ ...en, 'fangs.amount': forms });
  it.each([
    ['una clave sin traducir', without('join.prompt', en), 'join.prompt: falta'],
    ['una clave que no está en español', { ...en, 'join.promt': 'Join' }, 'join.promt: no está'],
    ['un texto vacío', { ...en, 'join.prompt': '' }, 'join.prompt'],
    ['un hueco mal escrito', plural({ one: '{cuont} Fang', other: '{count} Fangs' }), '{cuont}'],
    ['un hueco que se perdió', plural({ one: 'Fang', other: 'Fangs' }), '{count}'],
    ['un plural que es un texto suelto', { ...en, 'fangs.amount': '{count} Fangs' }, 'plural'],
    ['un plural al que le falta una forma', plural({ other: '{count} Fangs' }), '"one"'],
    ['una forma que no existe', plural({ uno: 'x', other: '{count}' }), 'fangs.amount'],
  ])('%s', (_name, english, message) => {
    const parse = () => parseTexts({ ...files, 'en.json': english });
    expect(parse).toThrow('content/textos/en.json');
    expect(parse).toThrow(message);
  });

  it('cada idioma pide sus propias formas de plural', () => {
    expect(() => parseTexts({ ...files, 'ru.json': en })).toThrow('"few"');
  });

  it('el español no puede faltar: es la referencia de los demás', () => {
    expect(() => parseTexts({ 'en.json': en })).toThrow('content/textos/es.json: falta el archivo');
  });

  it.each(['es_AR.json', 'zzz.json'])('%s no es un código de idioma', (file) => {
    expect(() => parseTexts({ ...files, [file]: en })).toThrow(`content/textos/${file}`);
  });
});
