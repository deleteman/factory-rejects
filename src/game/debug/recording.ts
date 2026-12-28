import type { Build } from '../../core/chain/chain';
import type { GameContent } from '../../core/content/schemas';
import { createReplay, recordStep, type Replay } from '../../core/replay/replay';
import type { PlayerId } from '../../core/simulation/commands';
import type { SimulationRunner } from '../loop/simulation-runner';

/** Graba la partida todo el tiempo, para poder guardarla cuando ya pasó algo raro. */
export class Recording {
  readonly #runner: SimulationRunner;
  #replay: Replay;

  constructor(runner: SimulationRunner) {
    this.#runner = runner;
    this.#replay = createReplay(runner.seed, runner.content);
    if (runner.state.tick > 0) this.restart();
    runner.onStep = (commands) => {
      recordStep(this.#replay, commands, runner.state);
    };
  }

  get replay(): Replay {
    return this.#replay;
  }

  get steps(): number {
    return this.#replay.checksums.length;
  }

  /** Descarta lo grabado y sigue desde este momento, sin tocar la partida. */
  restart(): void {
    const { seed, content, state } = this.#runner;
    this.#replay = createReplay(seed, content, state);
  }

  /** Una grabación tiene un solo contenido: con números distintos, empieza otra. */
  changeContent(content: GameContent): void {
    this.#runner.content = content;
    this.restart();
  }

  /** La build no es una acción de la partida: la grabación nueva ya empieza con ella puesta. */
  changeBuild(id: PlayerId, build: Build): void {
    this.#runner.setBuild(id, build);
    this.restart();
  }
}
