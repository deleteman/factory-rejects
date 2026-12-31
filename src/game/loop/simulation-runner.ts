import type { GameContent, LoadoutContent } from '../../core/content/schemas';
import type { Room } from '../../core/content/room-schema';
import type { Vector } from '../../core/math/vector';
import type { PlayerId, SimulationCommand } from '../../core/simulation/commands';
import { standingRoom } from '../../core/simulation/covers';
import { carriedBy } from '../../core/simulation/hazards/belts';
import type { SimulationEvent } from '../../core/simulation/events';
import {
  createSimulation,
  type BulletState,
  type EnemyBulletState,
  type DroppedState,
  type PlayerState,
  type EnemyState,
  type SimulationState,
  type ThrownWeaponState,
} from '../../core/simulation/simulation-state';
import { stepSimulation } from '../../core/simulation/step-simulation';
import { createWeapons } from '../../core/simulation/weapons/weapons';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';

// Con menos de 10 cuadros por segundo, o al volver de otra pestaña, la partida se atrasa en vez de
// correr muchos pasos juntos: nadie tiene que morir por algo que no llegó a ver.
const MAX_STEPS_PER_FRAME = 6;
// Sumar fracciones de paso deja errores mínimos: sin este margen, un paso se correría un cuadro tarde.
const ROUNDING_MARGIN = 1e-6;

export interface DrawPosition extends Vector {
  height: number;
  /** Si caminó en el último paso. Que se lo lleve una cinta no cuenta. */
  moving: boolean;
}

type Bullet = BulletState | EnemyBulletState;
type Body = PlayerState | EnemyState | DroppedState | ThrownWeaponState;

interface RunnerOptions {
  seed: number;
  content: GameContent;
  /** Las acciones de todos los jugadores para el paso que viene. */
  readCommands: (tick: number) => readonly SimulationCommand[];
}

/** Corre la simulación a paso fijo, sin importar a cuántos cuadros por segundo va la pantalla. */
export class SimulationRunner {
  readonly state: SimulationState;
  readonly seed: number;
  /** Se puede reemplazar en medio de la partida: vale desde el paso siguiente. */
  content: GameContent;
  /** Frena la simulación entera. Es del panel de depuración: en el juego nada pausa la pelea. */
  paused = false;
  /** Avisa cada paso ya dado, con las acciones que recibió. */
  onStep: ((commands: readonly SimulationCommand[]) => void) | undefined;
  readonly #readCommands: RunnerOptions['readCommands'];
  /** De cada cuerpo, dónde estaba en el paso anterior. */
  readonly #previousPositions = new WeakMap<Body, Vector & { height: number; carried: number }>();
  readonly #previousBullets = new WeakMap<Bullet, Vector>();
  #pendingSteps = 0;
  #requestedSteps = 0;

  constructor({ seed, content, readCommands }: RunnerOptions) {
    this.seed = seed;
    this.content = content;
    this.#readCommands = readCommands;
    this.state = createSimulation(seed);
  }

  /** La sala como está ahora, sin las coberturas rotas. */
  get room(): Room {
    return standingRoom(this.state, this.content.room);
  }

  /**
   * Cambia la sala sin cortar la partida. Las coberturas vuelven enteras, porque pueden ser
   * otras, y los enemigos y las armas del piso se van, porque donde estaban puede haber una pared.
   */
  changeRoom(room: Room): void {
    this.content = { ...this.content, room };
    this.state.covers = [];
    this.state.puddles.active = [];
    this.state.floorWeapons.lying = [];
    this.state.healthDrops.lying = [];
    this.state.thrown = [];
    this.state.keptPieces = [];
    this.removeEnemies();
  }

  /** Pasa a otra sala, y cada uno aparece en su lugar. */
  enterRoom(room: Room): void {
    this.changeRoom(room);
    this.state.bullets = [];
    this.state.away = [];
    for (const player of this.state.players) {
      player.position = { ...room.playerSpawns[player.id] };
      player.height = 0;
      player.motion = { type: 'grounded' };
      player.push = { x: 0, y: 0 };
      player.falls = 0;
      player.comeback = null;
    }
  }

  /** Lo que lleva un jugador, con las armas cargadas. Los tiros que ya salieron no cambian. */
  setLoadout(id: PlayerId, loadout: LoadoutContent): void {
    const player = this.state.players.find((candidate) => candidate.id === id);
    if (!player) return;
    const { active } = player;
    Object.assign(player, createWeapons(loadout, this.content));
    if (player.weapons[active]) player.active = active;
  }

  /** Saca los que hay. Si el contenido lo permite, después vuelve la primera oleada. */
  removeEnemies(): void {
    this.state.enemies.alive = [];
    this.state.enemyBullets = [];
    this.state.enemies.wave = 0;
    this.state.enemies.waitedTicks = 0;
  }

  /** Avanza lo que haya pasado desde el último cuadro y devuelve los eventos de esos pasos. */
  advance(elapsedMs: number): SimulationEvent[] {
    if (this.paused) {
      const steps = this.#requestedSteps;
      this.#requestedSteps = 0;
      return Array.from({ length: steps }, () => this.#step()).flat();
    }
    this.#pendingSteps += (elapsedMs * TICKS_PER_SECOND) / 1000;
    if (this.#pendingSteps > MAX_STEPS_PER_FRAME) this.#pendingSteps = MAX_STEPS_PER_FRAME;

    const events: SimulationEvent[] = [];
    while (this.#pendingSteps >= 1 - ROUNDING_MARGIN) {
      this.#pendingSteps = Math.max(0, this.#pendingSteps - 1);
      events.push(...this.#step());
    }
    return events;
  }

  /** Con la partida en pausa, avanza un solo paso en el próximo cuadro. */
  requestStep(): void {
    if (this.paused) this.#requestedSteps++;
  }

  /** Dónde dibujar a un jugador: entre el paso anterior y el actual, para que no vaya a saltos. */
  drawPosition(id: PlayerId): DrawPosition | undefined {
    const player = this.state.players.find((candidate) => candidate.id === id);
    return player && this.#drawBody(player);
  }

  drawEnemy(enemy: EnemyState): DrawPosition {
    return this.#drawBody(enemy);
  }

  drawDrop(drop: DroppedState | ThrownWeaponState): DrawPosition {
    return this.#drawBody(drop);
  }

  #drawBody(body: Body): DrawPosition {
    const current = { ...body.position, height: body.height };
    const previous = this.#previousPositions.get(body) ?? { ...current, carried: 0 };
    const moved = { x: current.x - previous.x, y: current.y - previous.y };
    const still = moved.x === 0 || Math.abs(moved.x - previous.carried) < ROUNDING_MARGIN;
    const moving = moved.y !== 0 || !still;
    const progress = this.#progress;
    return {
      x: previous.x + (current.x - previous.x) * progress,
      y: previous.y + (current.y - previous.y) * progress,
      height: previous.height + (current.height - previous.height) * progress,
      moving,
    };
  }

  /** Lo mismo para un tiro. El recién salido no tiene paso anterior: se lo dibuja un poco atrás. */
  drawBullet(bullet: Bullet): Vector {
    const { position, velocity } = bullet;
    const back = 1 - this.#progress;
    const previous = this.#previousBullets.get(bullet) ?? {
      x: position.x - velocity.x / TICKS_PER_SECOND,
      y: position.y - velocity.y / TICKS_PER_SECOND,
    };
    return {
      x: position.x + (previous.x - position.x) * back,
      y: position.y + (previous.y - position.y) * back,
    };
  }

  /** Cuánto del último paso ya se ve. En pausa se ve el estado exacto, no un punto intermedio. */
  get #progress(): number {
    return this.paused ? 1 : this.#pendingSteps;
  }

  #step(): SimulationEvent[] {
    const { players, enemies, floorWeapons, healthDrops, thrown } = this.state;
    const drops = [...floorWeapons.lying, ...healthDrops.lying, ...thrown];
    for (const body of [...players, ...enemies.alive, ...drops]) {
      const carried = 'motion' in body ? carriedBy(body, this.content) : 0;
      this.#previousPositions.set(body, { ...body.position, height: body.height, carried });
    }
    for (const bullet of [...this.state.bullets, ...this.state.enemyBullets]) {
      this.#previousBullets.set(bullet, { ...bullet.position });
    }
    const commands = this.#readCommands(this.state.tick);
    const events = stepSimulation(this.state, commands, this.content);
    for (const event of events) {
      // Cayó del cielo en su marca: que no se deslice desde donde estaba tirado.
      const landed = event.type === 'playerReturned' || event.type === 'playerArrived';
      const back = landed && players.find(({ id }) => id === event.playerId);
      if (back) this.#previousPositions.delete(back);
    }
    this.onStep?.(commands);
    return events;
  }
}
