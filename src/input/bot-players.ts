import type { GameContent } from '../core/content/schemas';
import type { PlayerId, SimulationCommand } from '../core/simulation/commands';
import type { SimulationState } from '../core/simulation/simulation-state';
import { createBot, playStep, type Bot } from './bot';

/** El primer lugar queda siempre para una persona, aunque los bots entren antes. */
const PLACES: readonly PlayerId[] = [1, 2, 3];

/** Compañeros que se manejan solos, para probar el juego de a varios con un solo mando. */
export class BotPlayers {
  readonly #bots: Bot[] = [];

  get ids(): PlayerId[] {
    return this.#bots.map(({ playerId }) => playerId);
  }

  /** Toma el primer lugar libre. Devuelve cuál, o `null` si no queda ninguno. */
  add({ players, tick }: Pick<SimulationState, 'players' | 'tick'>): PlayerId | null {
    const taken = new Set([...this.ids, ...players.map(({ id }) => id)]);
    const place = PLACES.find((id) => !taken.has(id));
    if (place === undefined) return null;
    this.#bots.push(createBot(place, tick * (PLACES.length + 1) + place));
    return place;
  }

  /** Lo que hacen en este paso. El que todavía no está en la partida, primero se suma. */
  readCommands(state: SimulationState, content: GameContent): SimulationCommand[] {
    return this.#bots.map((bot) =>
      state.players.some(({ id }) => id === bot.playerId)
        ? playStep(bot, state, content)
        : { type: 'join', playerId: bot.playerId },
    );
  }
}
