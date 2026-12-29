import { detectLanguage } from './detect-language';
import { parseTexts } from './parse-texts';
import { createTexts, type Texts } from './texts';

const files = import.meta.glob('/content/textos/*.json', { eager: true, import: 'default' });

/** Los textos en el idioma del sistema: lo normal es pasar `navigator.languages`. */
export function loadTexts(systemLanguages: readonly string[]): Texts {
  const languages = parseTexts(
    Object.fromEntries(
      Object.entries(files).map(([path, data]) => [path.replace('/content/textos/', ''), data]),
    ),
  );
  const language = detectLanguage(systemLanguages, Object.keys(languages));
  return createTexts(language, languages[language] ?? {});
}
