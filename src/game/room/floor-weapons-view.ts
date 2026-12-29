import type Phaser from 'phaser';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { FloorWeaponState } from '../../core/simulation/simulation-state';
import type { DrawPosition } from '../loop/simulation-runner';
import { PieceRow } from '../../ui/components/piece-row';
import { SIGN_DEPTH } from '../../ui/styles';
import type { SpriteLibrary } from '../sprites/sprite-library';
import { BorderedWeapon } from './bordered-weapon';
import type { Cover } from './covered-parts';
import { DropBeam } from './drop-beam';
import { addShadow, placeShadow } from './ground-shadow';
import { hover } from './hover';
import { Silhouette } from './silhouette';

/** El borde y el haz de las armas, según el GDD. */
const WHITE = 0xffffff;
// El PNG gira sobre su centro: acostada, su borde de abajo queda en el piso.
const CENTER_HEIGHT = 7;
// Encima del anillo más alto.
const PIECES_GAP = 13;
const BEAM_BEHIND = 0.0008;
const LIGHT_BEHIND = 0.0004;
const SPIN_PER_TICK = 0.35;
const FLY_TICKS = 9;
const FLY_RISE = 14;

interface View {
  tick: number;
  content: GameContent;
  covers: readonly Cover[];
}

class FloorWeaponView {
  readonly #weapon: BorderedWeapon;
  readonly #beam: DropBeam;
  readonly #pieces: PieceRow;
  readonly #shadow: Phaser.GameObjects.Image;
  readonly #hidden: Silhouette;
  readonly #startAngle: number;
  readonly #chassis: FloorWeaponState['chassis'];
  #landedAt: number | null = null;
  #restingSince: number | null = null;
  #facing: Vector = { x: 1, y: 0 };

  constructor(
    scene: Phaser.Scene,
    sprites: SpriteLibrary,
    { id, chassis, pieces }: FloorWeaponState,
  ) {
    this.#beam = new DropBeam(scene, sprites, { color: WHITE, rings: pieces.length });
    this.#pieces = new PieceRow(scene, sprites, { pieces, depth: SIGN_DEPTH });
    this.#shadow = addShadow(scene);
    this.#weapon = new BorderedWeapon(scene, sprites, WHITE);
    this.#hidden = new Silhouette(scene, WHITE);
    this.#chassis = chassis;
    // Una para cada lado, para que varias juntas no se vean calcadas.
    this.#startAngle = id % 2 === 0 ? 0 : Math.PI;
  }

  update(weapon: FloorWeaponState, position: DrawPosition, { tick, content, covers }: View): void {
    if (weapon.landed) this.#landedAt ??= tick;
    if (weapon.landed && weapon.rise === 0) this.#restingSince ??= tick;
    else this.#restingSince = null;
    const { lift, facing } = hover(tick - (this.#restingSince ?? tick), this.#startAngle);
    this.#facing = weapon.landed ? facing : spinning(tick * SPIN_PER_TICK);
    const at = { x: Math.round(position.x), y: Math.round(position.y) };
    const { room, floorWeapons } = content;
    placeShadow(this.#shadow, { ...weapon, radius: floorWeapons.bodyRadius }, { room, at });
    const age = this.#landedAt === null ? 0 : tick - this.#landedAt;
    this.#beam.update({
      x: at.x,
      y: this.#shadow.y,
      depth: position.y - BEAM_BEHIND,
      floorDepth: this.#shadow.depth,
      age,
    });
    this.#pieces.update({
      x: at.x,
      y: Math.round(this.#shadow.y) - this.#beam.top - PIECES_GAP,
      visible: DropBeam.isUp(age),
    });
    this.#place(
      { x: at.x, y: Math.round(at.y - position.height - lift) - CENTER_HEIGHT },
      position.y,
      this.#facing,
    );
    this.#hidden.update(this.#weapon.image, position.y, covers);
  }

  /** Ya no está en el piso: solo queda el arma, camino a quien la agarró. */
  leaveFloor(): Vector {
    this.#beam.destroy();
    this.#pieces.destroy();
    this.#shadow.destroy();
    this.#hidden.hide();
    const { x, y } = this.#weapon.image;
    return { x, y };
  }

  fly(at: Vector, depth: number): void {
    this.#place({ x: Math.round(at.x), y: Math.round(at.y) }, depth, this.#facing);
  }

  destroy(): void {
    this.#beam.destroy();
    this.#pieces.destroy();
    this.#shadow.destroy();
    this.#weapon.destroy();
    this.#hidden.destroy();
  }

  #place(at: Vector, depth: number, facing: Vector): void {
    const lightDepth = depth - LIGHT_BEHIND;
    this.#weapon.place(this.#chassis, facing, { ...at, depth, lightDepth });
  }
}

const spinning = (angle: number): Vector => ({ x: Math.cos(angle), y: Math.sin(angle) });

interface Flight {
  view: FloorWeaponView;
  from: Vector;
  startedAt: number;
  playerId: PlayerId;
}

/** Las armas del piso, con su luz, y las que vuelan hasta las manos de quien las agarró. */
export class FloorWeaponsView {
  readonly #scene: Phaser.Scene;
  readonly #sprites: SpriteLibrary;
  readonly #views = new Map<number, FloorWeaponView>();
  #flights: Flight[] = [];

  constructor(scene: Phaser.Scene, sprites: SpriteLibrary) {
    this.#scene = scene;
    this.#sprites = sprites;
  }

  /** Alguien la agarró: ya la tiene, y esto solo lo muestra. */
  pick(id: number, playerId: PlayerId, tick: number): void {
    const view = this.#views.get(id);
    if (!view) return;
    this.#views.delete(id);
    this.#flights.push({ view, from: view.leaveFloor(), startedAt: tick, playerId });
  }

  update(
    weapons: readonly FloorWeaponState[],
    view: View,
    draw: {
      weapon: (weapon: FloorWeaponState) => DrawPosition;
      player: (id: PlayerId) => DrawPosition | undefined;
    },
  ): void {
    const lying = new Set(weapons.map(({ id }) => id));
    for (const [id, gone] of this.#views) {
      if (lying.has(id)) continue;
      gone.destroy();
      this.#views.delete(id);
    }
    for (const weapon of weapons) this.#viewOf(weapon).update(weapon, draw.weapon(weapon), view);
    this.#flights = this.#flights.filter((flight) => {
      const progress = (view.tick - flight.startedAt) / FLY_TICKS;
      const player = draw.player(flight.playerId);
      if (progress >= 1 || !player) {
        flight.view.destroy();
        return false;
      }
      const hand = { x: player.x, y: player.y - player.height - view.content.players.handHeight };
      const { from } = flight;
      const arc = 4 * FLY_RISE * progress * (1 - progress);
      const at = {
        x: from.x + (hand.x - from.x) * progress,
        y: from.y + (hand.y - from.y) * progress - arc,
      };
      // Delante de quien la agarra, para que se la vea llegar.
      flight.view.fly(at, player.y + 1);
      return true;
    });
  }

  #viewOf(weapon: FloorWeaponState): FloorWeaponView {
    const existing = this.#views.get(weapon.id);
    if (existing) return existing;
    const created = new FloorWeaponView(this.#scene, this.#sprites, weapon);
    this.#views.set(weapon.id, created);
    return created;
  }
}
