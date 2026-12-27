import { expect, it } from 'vitest';
import { detectLanguage } from './detect-language';

it.each([
  ['es-UY', ['es-UY', 'en'], 'es'],
  ['en-US', ['en-US'], 'en'],
  ['el primero que tengamos, en el orden de la persona', ['fr-FR', 'es', 'en'], 'es'],
  ['uno que no tenemos cae en inglés', ['ja-JP'], 'en'],
  ['sin idioma del sistema', [], 'en'],
  ['no confunde idiomas que empiezan igual', ['est'], 'en'],
])('%s', (_name, system, expected) => {
  expect(detectLanguage(system, ['en', 'es'])).toBe(expected);
});

it('prefiere la variante exacta', () => {
  expect(detectLanguage(['pt-br'], ['pt', 'pt-BR'])).toBe('pt-BR');
});
