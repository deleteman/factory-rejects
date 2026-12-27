import type { SimulationState } from '../simulation/simulation-state';

/**
 * Resume el estado entero en un número de 32 bits (FNV-1a), para comparar dos partidas paso a paso.
 * Agregar un campo al estado también lo cambia: ahí las partidas grabadas se regeneran a propósito.
 */
export function checksumOf(state: SimulationState): number {
  const text = JSON.stringify(state);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  return hash >>> 0;
}
