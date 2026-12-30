import type { GameContent } from '../core/content/schemas';
import type { PlayerId, SimulationCommand } from '../core/simulation/commands';
import type { SimulationState } from '../core/simulation/simulation-state';
import { createBot, playStep, type Bot } from './bot';

/** El primer lugar queda siempre para una persona, aunque los bots entren antes. */
const PLACES: readonly PlayerId[] = [1, 2, 3];

/** Compañeros que se manejan solos, para probar el juego de a varios con un solo mando. */
export class BotPlayers {
  readonly #bots: Bot[] = [];
  /** Los que se van en el próximo paso. */
  #leaving: PlayerId[] = [];

  get ids(): PlayerId[] {
    return this.#bots.map(({ playerId }) => playerId);
  }

  /** Toma el primer lugar libre. Devuelve cuál, o `null` si no queda ninguno. */
  add({
    players,
    away,
    tick,
  }: Pick<SimulationState, 'players' | 'away' | 'tick'>): PlayerId | null {
    const taken = new Set([...this.ids, ...players.map(({ id }) => id)]);
    const free = PLACES.filter((id) => !taken.has(id));
    // Mejor no usar el lugar que le guardan a alguien que se fue.
    const place = free.find((id) => away.every((other) => other.id !== id)) ?? free[0];
    if (place === undefined) return null;
    this.#bots.push(createBot(place, tick * (PLACES.length + 1) + place));
    return place;
  }

  /** Saca al último que entró. Devuelve cuál, o `null` si no hay ninguno. */
  remove(): PlayerId | null {
    const bot = this.#bots.pop();
    if (!bot) return null;
    this.#leaving.push(bot.playerId);
    return bot.playerId;
  }

  /** Lo que hacen en este paso. El que todavía no está en la partida, primero se suma. */
  readCommands(state: SimulationState, content: GameContent): SimulationCommand[] {
    const leaving = this.#leaving.map((playerId) => ({ type: 'leave', playerId }) as const);
    this.#leaving = [];
    const others = this.#bots.map((bot): SimulationCommand =>
      state.players.some(({ id }) => id === bot.playerId)
        ? playStep(bot, state, content)
        : { type: 'join', playerId: bot.playerId },
    );
    return [...leaving, ...others];
  }
}
