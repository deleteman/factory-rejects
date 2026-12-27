import type { Vector } from '../math/vector';
import { createRandom, type RandomState } from '../random/random';
import type { PlayerId } from './commands';

export interface PlayerState {
  id: PlayerId;
  /** Centro del cuerpo, en los pies. */
  position: Vector;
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
