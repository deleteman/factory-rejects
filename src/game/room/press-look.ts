import type { GameContent } from '../../core/content/schemas';
import { secondsToTicks } from '../../core/simulation-constants';

/** Cuánto se queda abajo después de caer, y cuánto tarda en irse para arriba. En pasos. */
const REST = 14;
const RISE = 24;
/** El golpe final, que se tiene que ver caer. */
const SLAM = 5;
/** A cuántos píxeles del piso asoma, y hasta dónde baja mientras avisa. */
const TOP = 130;
const POISED = 70;

export interface PressLook {
  /** A cuántos píxeles del piso está. */
  lift: number;
  /** De 0 a 1: en cero está guardada en el techo. */
  alpha: number;
  /** De 0 a 1, qué tan oscura es la sombra que avisa dónde cae. */
  shadow: number;
  /** Si la placa del piso está en rojo. */
  alert: boolean;
}

/** Cada cuántos pasos cambia de color la placa mientras avisa. */
const BLINK = 6;

const HIDDEN: PressLook = { lift: TOP, alpha: 0, shadow: 0, alert: false };

const between = (from: number, to: number, share: number) => from + (to - from) * share;

/** Asoma y baja de a poco mientras avisa, cae de golpe, espera y se va. `since` es hace cuánto cayó. */
export function pressLook(
  since: number,
  { interval, warning }: GameContent['hazards']['press'],
): PressLook {
  const left = secondsToTicks(interval) - since;
  const warned = secondsToTicks(warning);
  if (left <= SLAM)
    return { lift: between(0, POISED, left / SLAM), alpha: 1, shadow: 1, alert: true };
  if (left <= warned) {
    const share = (warned - left) / (warned - SLAM);
    return {
      lift: between(TOP, POISED, share),
      alpha: Math.min(1, share * 3),
      shadow: share,
      alert: Math.floor((warned - left) / BLINK) % 2 === 0,
    };
  }
  if (since < REST) return { lift: 0, alpha: 1, shadow: 1, alert: false };
  const risen = (since - REST) / RISE;
  if (risen >= 1) return HIDDEN;
  return { lift: between(0, TOP, risen), alpha: 1 - risen, shadow: 1 - risen, alert: false };
}
