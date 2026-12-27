import Phaser from 'phaser';
import type { PlayerId, SimulationCommand } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { loadContent } from '../content/load-content';
import { SimulationRunner } from '../loop/simulation-runner';
import { PlayerView } from '../room/player-view';
import { addFloor } from '../room/room-floor';
import type { SpriteLibrary } from '../sprites/sprite-library';

const SEED = 1;

// Hasta que existan los controles, los dos jugadores entran solos.
function readCommands(tick: number): SimulationCommand[] {
  if (tick > 0) return [];
  return [
    { type: 'join', playerId: 0 },
    { type: 'join', playerId: 1 },
  ];
}

export class RoomScene extends Phaser.Scene {
  #sprites!: SpriteLibrary;
  #runner!: SimulationRunner;
  readonly #players = new Map<PlayerId, PlayerView>();

  constructor() {
    super('room');
  }

  init({ sprites }: { sprites: SpriteLibrary }): void {
    this.#sprites = sprites;
    this.#players.clear();
  }

  create(): void {
    const content = loadContent();
    this.#runner = new SimulationRunner({ seed: SEED, content, readCommands });
    addFloor(this, this.#sprites, content.testRoom);
  }

  override update(): void {
    // El tiempo real del cuadro: el que Phaser pasa por parámetro viene suavizado.
    for (const event of this.#runner.advance(this.game.loop.rawDelta)) this.#onEvent(event);
    for (const { id, facing } of this.#runner.state.players) {
      const position = this.#runner.drawPosition(id);
      if (position) this.#players.get(id)?.update(position, facing);
    }
  }

  #onEvent(event: SimulationEvent): void {
    this.#players.set(event.playerId, new PlayerView(this, this.#sprites, event.playerId));
  }
}
