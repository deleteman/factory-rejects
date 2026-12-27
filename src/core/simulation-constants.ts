/** Pasos de simulación por segundo. El núcleo mide el tiempo en pasos, nunca en milisegundos. */
export const TICKS_PER_SECOND = 60;

/** Convierte una duración del GDD, que está en segundos, a pasos enteros. */
export function secondsToTicks(seconds: number): number {
  return Math.round(seconds * TICKS_PER_SECOND);
}
