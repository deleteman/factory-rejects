import Phaser from 'phaser';
import type { PlayerId } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { PlayerInput } from '../../input/player-input';
import { loadContent } from '../content/load-content';
import { attachDebugPanel } from '../debug/debug-panel';
import { SimulationRunner } from '../loop/simulation-runner';
import { PlayerView } from '../room/player-view';
import { addFloor } from '../room/room-floor';
import type { SpriteLibrary } from '../sprites/sprite-library';

const SEED = 1;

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
    const input = new PlayerInput(this.game.canvas);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.dispose();
    });
    this.#runner = new SimulationRunner({
      seed: SEED,
      content,
      readCommands: () => input.readCommands(this.#runner.state.players),
    });
    addFloor(this, this.#sprites, content.testRoom);
    if (import.meta.env.DEV) attachDebugPanel(this, this.#runner);
  }

  override update(): void {
    // El tiempo real del cuadro: el que Phaser pasa por parámetro viene suavizado.
    for (const event of this.#runner.advance(this.game.loop.rawDelta)) this.#onEvent(event);
    const { tick, players } = this.#runner.state;
    const view = { tick, content: this.#runner.content.players };
    for (const player of players) {
      const position = this.#runner.drawPosition(player.id);
      if (position) this.#players.get(player.id)?.update(player, position, view);
    }
  }

  #onEvent(event: SimulationEvent): void {
    this.#players.set(event.playerId, new PlayerView(this, this.#sprites, event.playerId));
  }
}
