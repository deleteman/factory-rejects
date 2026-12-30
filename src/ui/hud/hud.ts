import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { landingHeight } from '../../core/simulation/comeback';
import { standing } from '../../core/simulation/health';
import type { SimulationState } from '../../core/simulation/simulation-state';
import type { SpriteLibrary } from '../../game/sprites/sprite-library';
import { BAR_SPRITES } from '../components/bar';
import { SLOT_SPRITE } from '../components/slot';
import { CHASSIS_ICONS, PIECE_ICONS } from '../icons';
import { JoinPrompt } from '../join-prompt';
import { FONTS } from '../text/bitmap-font';
import type { Texts } from '../text/texts';
import { panelCorner } from './corners';
import { LeaveBar } from './leave-bar';
import { PANEL_SIZE, PANEL_SPRITE, PlayerPanel } from './player-panel';
import { SKULL_SPRITES } from './skulls-view';
import { STREAK_PANEL_SPRITES } from './streak-panel';
import { Streaks } from './streaks';

export const HUD_SPRITES: readonly string[] = [
  PANEL_SPRITE,
  SLOT_SPRITE,
  ...BAR_SPRITES,
  ...Object.values(PIECE_ICONS),
  CHASSIS_ICONS,
  ...STREAK_PANEL_SPRITES,
  ...SKULL_SPRITES,
  ...Object.values(FONTS),
];

/** Lo que está siempre a la vista: un panel por jugador, con su Streak al lado, y el cartel para sumarse si no hay nadie. */
export class Hud {
  readonly #scene: Phaser.Scene;
  readonly #kit: { sprites: SpriteLibrary; texts: Texts };
  readonly #joinPrompt: JoinPrompt;
  readonly #streaks: Streaks;
  readonly #panels = new Map<PlayerId, { panel: PlayerPanel; leave: LeaveBar }>();

  constructor(scene: Phaser.Scene, kit: { sprites: SpriteLibrary; texts: Texts }) {
    this.#scene = scene;
    this.#kit = kit;
    this.#joinPrompt = new JoinPrompt(scene, kit.texts);
    this.#streaks = new Streaks(scene, kit);
  }

  /** `scroll` es la esquina de la sala que se ve en este cuadro, y `leaving`, cuánto mantuvo cada uno el botón de irse. */
  update(
    state: SimulationState,
    content: GameContent,
    {
      scroll,
      elapsedMs,
      leaving,
    }: { scroll: Vector; elapsedMs: number; leaving: ReadonlyMap<PlayerId, number> },
  ): void {
    const { tick, players, enemies } = state;
    this.#joinPrompt.update(players.length);
    // También donde va a volver cada caído: si no, un panel taparía su haz.
    const marks = players.flatMap(({ comeback }) =>
      comeback ? [{ position: comeback.mark, height: landingHeight(comeback.mark, content) }] : [],
    );
    const feet = [...standing(players), ...enemies.alive, ...marks].map(({ position, height }) => ({
      x: position.x - scroll.x,
      y: position.y - height - scroll.y,
    }));
    for (const [id, { panel, leave }] of this.#panels) {
      panel.show(players.some((player) => player.id === id));
      leave.update(leaving.get(id) ?? 0);
    }
    for (const player of players) {
      this.#panelOf(player.id).panel.update(player, { content, tick }, { feet, elapsedMs });
    }
    this.#streaks.update(state, content, { scroll, feet, elapsedMs });
  }

  /** De cada baja salta una calavera por jugador que la ganó, y vuela hasta su número. */
  kill(
    event: Extract<SimulationEvent, { type: 'enemyKilled' }>,
    state: SimulationState,
    content: GameContent,
  ): void {
    this.#streaks.kill(event, state, content);
  }

  cutStreak(id: PlayerId, tick: number): void {
    this.#streaks.cut(id, tick);
  }

  /** La sala cambió. */
  clear(): void {
    this.#streaks.clear();
  }

  /** Se comió una pieza, que quedó en ese slot fijo. */
  eat(id: PlayerId, slot: number, tick: number): void {
    this.#panels.get(id)?.panel.eat(slot, tick);
  }

  #panelOf(id: PlayerId): { panel: PlayerPanel; leave: LeaveBar } {
    const existing = this.#panels.get(id);
    if (existing) return existing;
    const rect = panelCorner(id, this.#scene.cameras.main, PANEL_SIZE);
    const color = this.#kit.sprites.playerColor(id);
    const panel = new PlayerPanel(this.#scene, this.#kit, { rect, color });
    const created = { panel, leave: new LeaveBar(this.#scene, this.#kit, { panel: rect, color }) };
    this.#panels.set(id, created);
    return created;
  }
}
