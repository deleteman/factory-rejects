import { expect, it } from 'vitest';
import { loadTexts } from './load-texts';

it('usa los textos del idioma del sistema', () => {
  expect(loadTexts(['es-UY']).text('join.prompt')).toBe('Cualquier botón para sumarse');
  expect(loadTexts(['en-GB']).text('join.prompt')).toBe('Press any button to join');
});
