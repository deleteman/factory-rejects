import { describe, expect, it } from 'vitest';
import en from '../../../content/textos/en.json';
import es from '../../../content/textos/es.json';
import { toTestLanguage } from './test-language';
import { createTexts } from './texts';

const spanish = createTexts('es', es);
const english = createTexts('en', en);
const testLanguage = createTexts('es', toTestLanguage(es));

describe('números', () => {
  it('1.180 en español y 1,180 en inglés', () => {
    expect(spanish.number(1180)).toBe('1.180');
    expect(english.number(1180)).toBe('1,180');
  });

  it('también dentro de un texto', () => {
    expect(spanish.text('fangs.amount', { count: 1180 })).toBe('1.180 Fangs');
    expect(english.text('fangs.amount', { count: 1180 })).toBe('1,180 Fangs');
  });
});

describe('plurales', () => {
  it.each([
    [0, '0 Fangs'],
    [1, '1 Fang'],
    [2, '2 Fangs'],
    [1_000_000, '1.000.000 Fangs'],
  ])('%i', (count, expected) => {
    expect(spanish.text('fangs.amount', { count })).toBe(expected);
  });
});

describe('idioma de prueba', () => {
  it('es al menos un 40% más largo que el español', () => {
    const lengths = [
      [testLanguage.text('join.prompt'), spanish.text('join.prompt')],
      ...[1, 1180].map((count) => [
        testLanguage.text('fangs.amount', { count }),
        spanish.text('fangs.amount', { count }),
      ]),
    ];
    for (const [long = '', short = ''] of lengths) {
      expect(long.length).toBeGreaterThanOrEqual(short.length * 1.4);
    }
  });

  it('marca principio y fin, para ver si un texto quedó cortado', () => {
    expect(testLanguage.text('join.prompt')).toMatch(/^\[.*\]$/);
  });

  it('cambia las letras y conserva los números', () => {
    const text = testLanguage.text('fangs.amount', { count: 1180 });
    expect(text).toContain('1.180');
    expect(text).not.toContain('Fangs');
  });
});
