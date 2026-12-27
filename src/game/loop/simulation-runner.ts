import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId, SimulationCommand } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { createSimulation, type SimulationState } from '../../core/simulation/simulation-state';
import { stepSimulation } from '../../core/simulation/step-simulation';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';

// Con menos de 10 cuadros por segundo, o al volver de otra pestaña, la partida se atrasa en vez de
// correr muchos pasos juntos: nadie tiene que morir por algo que no llegó a ver.
const MAX_STEPS_PER_FRAME = 6;
// Sumar fracciones de paso deja errores mínimos: sin este margen, un paso se correría un cuadro tarde.
const ROUNDING_MARGIN = 1e-6;

interface RunnerOptions {
  seed: number;
  content: GameContent;
  /** Las acciones de todos los jugadores para el paso que viene. */
  readCommands: (tick: number) => readonly SimulationCommand[];
}

/** Corre la simulación a paso fijo, sin importar a cuántos cuadros por segundo va la pantalla. */
export class SimulationRunner {
  readonly state: SimulationState;
  readonly #options: RunnerOptions;
  readonly #previousPositions = new Map<PlayerId, Vector>();
  #pendingSteps = 0;

  constructor(options: RunnerOptions) {
    this.#options = options;
    this.state = createSimulation(options.seed);
  }

  /** Avanza lo que haya pasado desde el último cuadro y devuelve los eventos de esos pasos. */
  advance(elapsedMs: number): SimulationEvent[] {
    this.#pendingSteps += (elapsedMs * TICKS_PER_SECOND) / 1000;
    if (this.#pendingSteps > MAX_STEPS_PER_FRAME) this.#pendingSteps = MAX_STEPS_PER_FRAME;

    const events: SimulationEvent[] = [];
    while (this.#pendingSteps >= 1 - ROUNDING_MARGIN) {
      this.#pendingSteps = Math.max(0, this.#pendingSteps - 1);
      events.push(...this.#step());
    }
    return events;
  }

  /** Dónde dibujar a un jugador: entre el paso anterior y el actual, para que no vaya a saltos. */
  drawPosition(id: PlayerId): Vector | undefined {
    const current = this.state.players.find((player) => player.id === id)?.position;
    if (!current) return undefined;
    const previous = this.#previousPositions.get(id) ?? current;
    return {
      x: previous.x + (current.x - previous.x) * this.#pendingSteps,
      y: previous.y + (current.y - previous.y) * this.#pendingSteps,
    };
  }

  #step(): SimulationEvent[] {
    for (const { id, position } of this.state.players) {
      this.#previousPositions.set(id, { ...position });
    }
    const { content, readCommands } = this.#options;
    return stepSimulation(this.state, readCommands(this.state.tick), content);
  }
}
