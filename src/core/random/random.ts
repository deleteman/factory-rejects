/** Estado del azar. Es un dato simple: copiarlo copia también lo que va a salir después. */
export interface RandomState {
  value: number;
}

export function createRandom(seed: number): RandomState {
  return { value: seed >>> 0 };
}

/** Uno cualquiera, todos con la misma chance. */
export function pickRandom<Item>(random: RandomState, items: readonly Item[]): Item {
  const item = items[Math.floor(nextRandom(random) * items.length)];
  if (item === undefined) throw new Error('No hay de dónde elegir');
  return item;
}

/** Próximo número entre 0 y 1, sin incluir el 1. Algoritmo mulberry32: solo usa enteros de 32 bits. */
export function nextRandom(random: RandomState): number {
  random.value = (random.value + 0x6d2b79f5) >>> 0;
  let mixed = random.value;
  mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
}
