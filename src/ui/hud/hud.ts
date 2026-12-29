import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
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
import { PANEL_SIZE, PANEL_SPRITE, PlayerPanel } from './player-panel';

export const HUD_SPRITES: readonly string[] = [
  PANEL_SPRITE,
  SLOT_SPRITE,
  ...BAR_SPRITES,
  ...Object.values(PIECE_ICONS),
  CHASSIS_ICONS,
  ...Object.values(FONTS),
];

/** Lo que está siempre a la vista: un panel por jugador, y el cartel para sumarse si no hay nadie. */
export class Hud {
  readonly #scene: Phaser.Scene;
  readonly #kit: { sprites: SpriteLibrary; texts: Texts };
  readonly #joinPrompt: JoinPrompt;
  readonly #panels = new Map<PlayerId, PlayerPanel>();

  constructor(scene: Phaser.Scene, kit: { sprites: SpriteLibrary; texts: Texts }) {
    this.#scene = scene;
    this.#kit = kit;
    this.#joinPrompt = new JoinPrompt(scene, kit.texts);
  }

  /** `scroll` es la esquina de la sala que se ve en este cuadro. */
  update(
    { tick, players, enemies }: SimulationState,
    content: GameContent,
    { scroll, elapsedMs }: { scroll: Vector; elapsedMs: number },
  ): void {
    this.#joinPrompt.update(players.length);
    const feet = [...standing(players), ...enemies.alive].map(({ position, height }) => ({
      x: position.x - scroll.x,
      y: position.y - height - scroll.y,
    }));
    for (const player of players) {
      this.#panelOf(player.id).update(player, { content, tick }, { feet, elapsedMs });
    }
  }

  /** Se comió una pieza, que quedó en ese slot fijo. */
  eat(id: PlayerId, slot: number, tick: number): void {
    this.#panels.get(id)?.eat(slot, tick);
  }

  #panelOf(id: PlayerId): PlayerPanel {
    const existing = this.#panels.get(id);
    if (existing) return existing;
    const rect = panelCorner(id, this.#scene.cameras.main, PANEL_SIZE);
    const color = this.#kit.sprites.playerColor(id);
    const panel = new PlayerPanel(this.#scene, this.#kit, { rect, color });
    this.#panels.set(id, panel);
    return panel;
  }
}
