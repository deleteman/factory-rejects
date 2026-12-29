import type { PlayerId } from '../../core/simulation/commands';
import type { EffectEvent } from './pick-effects';

/** Con la SMG salen diez por segundo: encimados, taparían todo aunque cada uno sea transparente. */
const EVERY_MS = 200;

/** Deja pasar de a uno los Blast que salen del arma de cada jugador. */
export class MuzzleBlasts {
  readonly #last = new Map<PlayerId, number>();

  lets(event: EffectEvent, now: number): boolean {
    if (event.type !== 'explosion' || event.muzzleOf === undefined) return true;
    if (now - (this.#last.get(event.muzzleOf) ?? -Infinity) < EVERY_MS) return false;
    this.#last.set(event.muzzleOf, now);
    return true;
  }
}
