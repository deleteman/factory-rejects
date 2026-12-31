import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { isDown } from '../../core/simulation/health';
import type { PlayerState, SimulationState } from '../../core/simulation/simulation-state';
import { levelOf } from '../../core/streak/streak';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import type { Texts } from '../text/texts';
import { panelCorner, streakCorner } from './corners';
import { PANEL_SIZE } from './player-panel';
import { SkullFlights, type NewSkull } from './skull-flights';
import { SkullsView } from './skulls-view';
import { streakLook } from './streak-look';
import { STREAK_PANEL_SIZE, StreakPanel } from './streak-panel';

type EnemyKilled = Extract<SimulationEvent, { type: 'enemyKilled' }>;

/** De los pies al medio del cuerpo, de donde salta la calavera. */
const BODY_CENTER = 12;
/** Entre las de una baja compartida: una encima de otra, se vería una sola. */
const SIDE_BY_SIDE = 15;

/** Las calaveras que salta cada baja: una por jugador en pie que la ganó. */
export function skullsFor(
  { killers, position, height }: Pick<EnemyKilled, 'killers' | 'position' | 'height'>,
  players: readonly Pick<PlayerState, 'id' | 'health' | 'streak'>[],
  content: Pick<GameContent, 'streak'>,
): NewSkull[] {
  const winners = players.filter((player) => killers.includes(player.id) && !isDown(player));
  return winners.map(({ id, streak }, index) => {
    const level = levelOf(streak.kills, content);
    const aside = (index - (winners.length - 1) / 2) * SIDE_BY_SIDE;
    const from = { x: position.x + aside, y: position.y - height - BODY_CENTER };
    return { playerId: id, small: level === 'x2' || level === 'x3', from };
  });
}

/** Las Streaks en pantalla: el panel de cada una y las calaveras que van hacia él. */
export class Streaks {
  readonly #scene: Phaser.Scene;
  readonly #kit: { sprites: SpriteLibrary; texts: Texts };
  readonly #flights = new SkullFlights();
  readonly #skulls: SkullsView;
  readonly #panels = new Map<PlayerId, StreakPanel>();
  readonly #cutAt = new Map<PlayerId, number>();

  constructor(scene: Phaser.Scene, kit: { sprites: SpriteLibrary; texts: Texts }) {
    this.#scene = scene;
    this.#kit = kit;
    this.#skulls = new SkullsView(scene, kit.sprites);
  }

  kill(event: EnemyKilled, { players, tick }: SimulationState, content: GameContent): void {
    this.#flights.add(skullsFor(event, players, content), tick);
  }

  cut(id: PlayerId, tick: number): void {
    this.#flights.forget(id);
    this.#cutAt.set(id, tick);
  }

  clear(): void {
    this.#flights.clear();
    this.#cutAt.clear();
  }

  update(
    { tick, players, enemies }: SimulationState,
    content: GameContent,
    view: { scroll: Vector; feet: readonly Vector[]; elapsedMs: number },
  ): void {
    const skulls = this.#flights.shown(tick);
    const frozen = enemies.alive.length === 0;
    for (const [id, panel] of this.#panels) panel.show(players.some((player) => player.id === id));
    for (const player of players) {
      const look = streakLook(player.streak, content, {
        ...{ tick, frozen, pending: this.#flights.pending(player.id) },
        cutAt: this.#cutAt.get(player.id) ?? null,
      });
      this.#panelOf(player.id).update(look, { tick, down: isDown(player) }, view);
    }
    const targetOf = (id: PlayerId) => this.#panelOf(id).target;
    this.#skulls.update(skulls, { tick, scroll: view.scroll, targetOf });
  }

  #panelOf(id: PlayerId): StreakPanel {
    const existing = this.#panels.get(id);
    if (existing) return existing;
    const panel = panelCorner(id, this.#scene.cameras.main, PANEL_SIZE);
    const place = {
      rect: streakCorner(id, panel, STREAK_PANEL_SIZE),
      color: this.#kit.sprites.playerColor(id),
    };
    const created = new StreakPanel(this.#scene, this.#kit, place);
    this.#panels.set(id, created);
    return created;
  }
}
