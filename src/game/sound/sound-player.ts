import type Phaser from 'phaser';
import type { SimulationEvent } from '../../core/simulation/events';
import { pickSounds, SoundGaps, type SoundName } from './pick-sounds';
import { soundOptions } from './sound-options';
import { soundSheet } from './sound-sheet';

/** La tecla que habilita el audio es la misma que suma al primer jugador: el audio tarda un poco más. */
const UNLOCK_MS = 400;
const NOTHING_MISSED: { events: readonly SimulationEvent[]; atMs: number } = {
  events: [],
  atMs: -Infinity,
};

/** Hace sonar lo que pasó. Sin audio en el navegador, no hace nada. */
export class SoundPlayer {
  readonly #manager: Phaser.Sound.WebAudioSoundManager | null;
  readonly #gaps = new SoundGaps();
  /** Lo último que pasó mientras el navegador no dejaba sonar. */
  #missed = NOTHING_MISSED;

  constructor(manager: Phaser.Sound.WebAudioSoundManager | null) {
    this.#manager = manager;
  }

  /** Una vez por cuadro. `most` es cuántas veces ejecuta su cadena un arma llena al explotar. */
  play(events: readonly SimulationEvent[], most: number): void {
    const manager = this.#manager;
    if (!manager) return;
    const nowMs = performance.now();
    // El navegador no deja sonar nada hasta el primer clic o la primera tecla. Lo que se le pida
    // antes sonaría todo junto en ese momento.
    if (manager.context.state !== 'running') {
      if (events.length > 0) this.#missed = { events, atMs: nowMs };
      return;
    }
    const missed = nowMs - this.#missed.atMs < UNLOCK_MS ? this.#missed.events : [];
    this.#missed = NOTHING_MISSED;
    for (const [name, loudness] of pickSounds([...missed, ...events], most)) {
      this.#playOne(manager, { name, loudness, nowMs });
    }
  }

  #playOne(
    manager: Phaser.Sound.WebAudioSoundManager,
    { name, loudness, nowMs }: { name: SoundName; loudness: number; nowMs: number },
  ): void {
    const { volumen, espera, variacion } = soundSheet[name];
    if (!manager.game.cache.audio.has(name)) return;
    if (!this.#gaps.take(name, { nowMs, gapMs: espera * 1000 })) return;
    manager.play(name, {
      volume: volumen * loudness * soundOptions.volume,
      detune: (Math.random() * 2 - 1) * variacion,
    });
  }
}
