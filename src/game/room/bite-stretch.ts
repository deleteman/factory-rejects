import type { Stretch } from './jump-stretch';

/** Se estira al abrir la boca, se aplasta al cerrarla y vuelve. Cada paso con su alto. */
const POSES = [
  { tick: 0, tall: 1 },
  { tick: 4, tall: 1.24 },
  { tick: 9, tall: 0.74 },
  { tick: 14, tall: 1.1 },
  { tick: 20, tall: 1 },
] as const;

/** Cómo se deforma un monstruo al comer, según hace cuántos pasos mordió. */
export function biteStretch(ticks: number): Stretch {
  const next = POSES.findIndex(({ tick }) => tick > ticks);
  const [from, to] = [POSES[next - 1], POSES[next]];
  if (!from || !to) return { x: 1, y: 1 };
  const tall = from.tall + ((to.tall - from.tall) * (ticks - from.tick)) / (to.tick - from.tick);
  // Lo que gana de alto lo pierde de ancho.
  return { x: 2 - tall, y: tall };
}
