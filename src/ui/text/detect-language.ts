const FALLBACK = 'en';

/** Elige entre los idiomas del juego según los del sistema, que vienen en orden de preferencia. */
export function detectLanguage(system: readonly string[], available: readonly string[]): string {
  for (const wanted of system.map((language) => language.toLowerCase())) {
    const [base] = wanted.split('-');
    const found =
      available.find((language) => language.toLowerCase() === wanted) ??
      available.find((language) => language === base);
    if (found) return found;
  }
  return FALLBACK;
}
