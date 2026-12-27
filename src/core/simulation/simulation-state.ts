import type { Vector } from '../math/vector';
import { createRandom, type RandomState } from '../random/random';
import type { PlayerId } from './commands';

/**
 * En qué parte del salto está. `ticks` cuenta los pasos desde que empezó esa parte, y `from` es la
 * altura desde donde saltó o cayó. `falling` es bajar caminando: no termina en un aterrizaje lento.
 */
export type PlayerMotion =
  | { type: 'grounded' }
  | { type: 'airborne'; ticks: number; from: number }
  | { type: 'falling'; ticks: number; from: number }
  | { type: 'landing'; ticks: number };

export interface PlayerState {
  id: PlayerId;
  /** Centro del cuerpo, en los pies. */
  position: Vector;
  /** A cuántos píxeles del piso está, parado en una plataforma o en el aire. */
  height: number;
  motion: PlayerMotion;
  /** Hacia dónde mira, con largo 1. */
  facing: Vector;
}

/** La partida entera. Son datos simples, que se pueden copiar, comparar y guardar. */
export interface SimulationState {
  tick: number;
  random: RandomState;
  /** En el orden en que se sumaron. */
  players: PlayerState[];
}

export function createSimulation(seed: number): SimulationState {
  return { tick: 0, random: createRandom(seed), players: [] };
}
