import Phaser from 'phaser';
import type { Room } from '../../core/content/room-schema';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import { isDown, standing } from '../../core/simulation/health';
import { Hud } from '../../ui/hud/hud';
import { DamageSigns } from '../../ui/damage-signs';
import { FloatingSigns, SECOND_ROW } from '../../ui/floating-signs';
import { COLORS, STREAK_COLORS } from '../../ui/styles';
import type { Texts } from '../../ui/text/texts';
import { loadTexts } from '../../ui/text/load-texts';
import { BotPlayers } from '../../input/bot-players';
import { PlayerInput } from '../../input/player-input';
import { GroupCamera } from '../camera/group-camera';
import { isInView, Shake, shakeWithin } from '../camera/shake';
import { comfort } from '../effects/comfort';
import { Effects } from '../effects/effects';
import { isEffect, type EffectEvent } from '../effects/pick-effects';
import { attachDebugPanel } from '../debug/debug-panel';
import { SimulationRunner } from '../loop/simulation-runner';
import { BulletsView } from '../room/bullets-view';
import { scatterBones } from '../room/bones-view';
import { FloorWeaponsView } from '../room/floor-weapons-view';
import { platformCovers } from '../room/covered-parts';
import { HazardsView } from '../room/hazards-view';
import { HealthDropsView } from '../room/health-drops-view';
import { KeptPiecesView } from '../room/kept-pieces-view';
import { PuddlesView } from '../room/puddles-view';
import { PlayerView } from '../room/player-view';
import { ComebackMarksView } from '../room/comeback-marks-view';
import { EnemyBulletsView } from '../room/enemy-bullets-view';
import { EnemiesView } from '../room/enemies-view';
import { roomSprites, RoomView } from '../room/room-view';
import { ThrownWeaponsView } from '../room/thrown-weapons-view';
import type { SoundName } from '../sound/pick-sounds';
import type { SoundPlayer } from '../sound/sound-player';
import type { SpriteLibrary } from '../sprites/sprite-library';

const SEED = 1;

export interface RoomSceneData {
  sprites: SpriteLibrary;
  sounds: SoundPlayer;
  content: GameContent;
}

type CoverEvent = Extract<SimulationEvent, { cover: number }>;

function isCoverChange(event: SimulationEvent): event is CoverEvent {
  return 'cover' in event;
}

type EnemyEvent = Exclude<Extract<SimulationEvent, { enemy: number }>, HeardEvent>;

function isAboutEnemy(event: Exclude<SimulationEvent, HeardEvent>): event is EnemyEvent {
  return 'enemy' in event;
}

/** Lo que sacude una prensa al pegar: unos 3 píxeles. */
const PRESS_FORCE = 0.6;

/** De estos, lo que se ve ya sale del estado. */
const HEARD_ONLY = [
  'weaponFired',
  'weaponThrown',
  'enemyFired',
  'puddleLeft',
  'pressFell',
  'waveEntered',
] as const;
type HeardEvent = Extract<SimulationEvent, { type: (typeof HEARD_ONLY)[number] }>;

function isOnlyHeard(event: SimulationEvent): event is HeardEvent {
  return HEARD_ONLY.some((type) => type === event.type);
}

type HurtEvent = Extract<SimulationEvent, { type: 'playerHit' | 'playerDown' | 'playerScalded' }>;

type StreakEvent = Extract<SimulationEvent, { type: 'streakRaised' | 'streakCut' }>;

type PickEvent = Extract<SimulationEvent, { type: 'healthPicked' | 'weaponPicked' }>;

type PlayerEvent =
  Extract<SimulationEvent, { type: 'playerJoined' }> | HurtEvent | StreakEvent | PickEvent;

export class RoomScene extends Phaser.Scene {
  #sprites!: SpriteLibrary;
  #sounds!: SoundPlayer;
  #content!: GameContent;
  #runner!: SimulationRunner;
  #camera!: GroupCamera;
  #bullets!: BulletsView;
  #enemies!: EnemiesView;
  #enemyBullets!: EnemyBulletsView;
  #puddles!: PuddlesView;
  #floorWeapons!: FloorWeaponsView;
  #healthDrops!: HealthDropsView;
  #thrown!: ThrownWeaponsView;
  #keptPieces!: KeptPiecesView;
  #marks!: ComebackMarksView;
  #room!: RoomView;
  #hazards!: HazardsView;
  #effects!: Effects;
  #shake!: Shake;
  #input!: PlayerInput;
  #texts!: Texts;
  /** La esquina de la sala que se ve, sin contar la sacudida. */
  #scroll: Vector = { x: 0, y: 0 };
  #hud!: Hud;
  #signs!: FloatingSigns;
  #streakSigns!: FloatingSigns;
  #damage!: DamageSigns;
  readonly #players = new Map<PlayerId, PlayerView>();

  constructor() {
    super('room');
  }

  init({ sprites, sounds, content }: RoomSceneData): void {
    this.#sprites = sprites;
    this.#sounds = sounds;
    this.#content = content;
    this.#camera = new GroupCamera();
    this.#shake = new Shake();
    this.#players.clear();
  }

  create(): void {
    const content = this.#content;
    const input = new PlayerInput(this.game.canvas);
    this.#input = input;
    const bots = new BotPlayers();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.dispose();
    });
    this.#runner = new SimulationRunner({
      seed: SEED,
      content,
      readCommands: () => {
        // Se apunta a lo que muestra el último cuadro, que es lo que vio quien mueve el mouse. La
        // sacudida no cuenta: movería la mira.
        const { x, y } = this.#scroll;
        const { state, content: current } = this.#runner;
        const { handHeight } = current.players;
        const placement = { players: state.players, camera: { x, y }, handHeight, bots: bots.ids };
        return [...bots.readCommands(state, current), ...input.readCommands(placement)];
      },
    });
    this.#bullets = new BulletsView(this, this.#sprites);
    this.#enemies = new EnemiesView(this, this.#sprites);
    this.#enemyBullets = new EnemyBulletsView(this, this.#sprites);
    this.#puddles = new PuddlesView(this, this.#sprites);
    this.#floorWeapons = new FloorWeaponsView(this, this.#sprites);
    this.#healthDrops = new HealthDropsView(this, this.#sprites);
    this.#thrown = new ThrownWeaponsView(this, this.#sprites);
    this.#keptPieces = new KeptPiecesView(this, this.#sprites);
    this.#room = new RoomView(this, this.#sprites);
    this.#hazards = new HazardsView(this, this.#sprites);
    this.#effects = new Effects(this, this.#sprites, this.#shake);
    this.#texts = loadTexts(navigator.languages);
    this.#hud = new Hud(this, { sprites: this.#sprites, texts: this.#texts });
    this.#marks = new ComebackMarksView(this, { sprites: this.#sprites, texts: this.#texts });
    this.#signs = new FloatingSigns(this, this.#sprites);
    this.#streakSigns = new FloatingSigns(this, this.#sprites, SECOND_ROW);
    this.#damage = new DamageSigns(this, { sprites: this.#sprites, texts: this.#texts });
    this.#showRoom(content.room);
    if (!import.meta.env.DEV) return;
    const showRoom = async (room: Room) => {
      await this.#sprites.loadMissing(roomSprites(room));
      this.#showRoom(room);
    };
    attachDebugPanel(this, { runner: this.#runner, bots, showRoom });
  }

  override update(): void {
    // El tiempo real del cuadro: el que Phaser pasa por parámetro viene suavizado.
    const elapsedMs = this.game.loop.rawDelta;
    const events = this.#runner.advance(elapsedMs);
    for (const event of events) {
      if (event.type === 'pressFell') this.#feelPress(event.position);
      if (!isOnlyHeard(event)) this.#onEvent(event);
    }
    const { tick, players, enemies, enemyBullets, floorWeapons, thrown, keptPieces } =
      this.#runner.state;
    const content = { ...this.#runner.content, room: this.#runner.room };
    // Antes que los personajes: lo que queda atrás de una prensa se ve como silueta.
    this.#hazards.update(tick, content);
    const platforms = platformCovers(content.room.platforms, content.players.bodyRadius);
    const view = { tick, content, covers: [...platforms, ...this.#hazards.covers] };
    // Sigue a los que pelean. Si cayeron todos, los sigue encuadrando.
    const someoneStands = standing(players).length > 0;
    const positions: Vector[] = [];
    const feet: SoundName[] = [];
    for (const player of players) {
      const position = this.#runner.drawPosition(player.id);
      if (!position) continue;
      if (!someoneStands || !isDown(player)) positions.push(position);
      const footfall = this.#players.get(player.id)?.update(player, position, view);
      if (footfall) feet.push(footfall);
    }
    this.#room.update(tick / TICKS_PER_SECOND);
    this.#sounds.play({ events, feet, most: view.content.throwing.executions });
    this.#enemies.update(enemies.alive, view, (enemy) => this.#runner.drawEnemy(enemy));
    this.#enemyBullets.update(enemyBullets, view, (bullet) => this.#runner.drawBullet(bullet));
    this.#puddles.update(this.#runner.state.puddles.active, view);
    this.#damage.update(tick, view.content);
    this.#floorWeapons.update(floorWeapons.lying, view, {
      weapon: (weapon) => this.#runner.drawDrop(weapon),
      player: (id) => this.#runner.drawPosition(id),
    });
    this.#healthDrops.update(this.#runner.state.healthDrops.lying, view, (drop) =>
      this.#runner.drawDrop(drop),
    );
    this.#thrown.update(thrown, view.content, (weapon) => this.#runner.drawDrop(weapon));
    this.#keptPieces.update(keptPieces, view.content, (id) => this.#runner.drawPosition(id));
    this.#bullets.update(this.#runner.state, view.content, (bullet) =>
      this.#runner.drawBullet(bullet),
    );
    this.#marks.update(players, tick, view.content);
    this.#effects.show(view.content, (id) => this.#runner.drawPosition(id));
    this.#follow(positions, elapsedMs);
    const scroll = this.#scroll;
    const { width, height } = this.cameras.main;
    for (const signs of [this.#signs, this.#streakSigns]) {
      signs.update(tick, { ...scroll, width, height }, (id) => this.#runner.drawPosition(id));
    }
    this.#hud.update(this.#runner.state, view.content, {
      ...{ scroll, elapsedMs, leaving: this.#input.leaving },
    });
  }

  #follow(positions: readonly Vector[], elapsedMs: number): void {
    const { room } = this.#runner.content;
    const camera = this.cameras.main;
    // Antes de que se sume alguien, se ve dónde va a aparecer.
    const group = positions.length > 0 ? positions : room.playerSpawns;
    const view = { screen: camera, room };
    this.#scroll = this.#camera.update(group, view, elapsedMs);
    const shaken = shakeWithin(this.#scroll, this.#shake.update(elapsedMs, comfort.shake), view);
    camera.setScroll(shaken.x, shaken.y);
  }

  #showRoom(room: Room): void {
    this.#room.show(room, this.#runner.content.players.bodyRadius);
    this.#hazards.show(room);
    this.#effects.clear();
    this.#damage.clear();
    this.#puddles.clear();
    this.#hud.clear();
  }

  /** Cae cada pocos segundos: si no se ve, que no tiemble la pantalla sin motivo. */
  #feelPress(position: Vector): void {
    if (isInView(position, this.#scroll, this.cameras.main)) this.#shake.hit(PRESS_FORCE);
  }

  #onEvent(event: Exclude<SimulationEvent, HeardEvent>): void {
    if (isEffect(event)) {
      this.#showEffect(event);
      return;
    }
    if (isCoverChange(event)) {
      this.#changeCover(event);
      return;
    }
    if (isAboutEnemy(event)) {
      this.#changeEnemy(event);
      return;
    }
    if (event.type === 'roomRestarted') this.#showRoom(this.#runner.content.room);
    else this.#changePlayer(event);
  }

  #changePlayer(event: PlayerEvent): void {
    switch (event.type) {
      case 'playerJoined':
        this.#players.set(event.playerId, new PlayerView(this, this.#sprites, event.playerId));
        break;
      case 'playerHit':
      case 'playerDown':
      case 'playerScalded':
        this.#hurtPlayer(event);
        break;
      case 'streakRaised':
      case 'streakCut':
        this.#changeStreak(event);
        break;
      case 'healthPicked':
      case 'weaponPicked':
        this.#pickUp(event);
        break;
    }
  }

  #showEffect(event: EffectEvent): void {
    this.#effects.add(event);
    if (event.type === 'pieceEaten') this.#eat(event);
    if (event.type === 'playerLeft') {
      this.#players.get(event.playerId)?.destroy();
      this.#players.delete(event.playerId);
    }
  }

  #changeStreak({ type, playerId, level }: StreakEvent): void {
    if (type === 'streakCut') {
      this.#hud.cutStreak(playerId, this.#runner.state.tick);
      return;
    }
    // La primera baja no lleva cartel: aparecería después de cada corte.
    if (level === 'x1') return;
    this.#streakSigns.show(playerId, this.#texts.text('streak.raised', { level }), {
      tick: this.#runner.state.tick,
      shout: true,
      color: STREAK_COLORS[level],
    });
  }

  #pickUp(event: PickEvent): void {
    const { tick } = this.#runner.state;
    const { playerId } = event;
    if (event.type === 'weaponPicked') {
      this.#floorWeapons.pick(event.weapon, playerId, tick);
      this.#signs.show(playerId, this.#texts.text(`chassis.${event.chassis}`), { tick });
      return;
    }
    this.#players.get(playerId)?.heal(tick);
    this.#signs.show(
      playerId,
      this.#texts.text('health.healed', { amount: Math.ceil(event.healed) }),
      {
        ...{ tick, color: COLORS.health },
      },
    );
  }

  #hurtPlayer(event: HurtEvent): void {
    const { tick } = this.#runner.state;
    const player = this.#players.get(event.playerId);
    if (event.type === 'playerScalded') player?.scald(event.kind, tick);
    else player?.hit(tick);
  }

  #changeCover({ type, cover }: CoverEvent): void {
    if (type === 'coverHit') this.#room.hitCover(cover);
    else if (type === 'coverLit') this.#room.lightCover(cover);
    else this.#room.breakCover(cover);
  }

  #changeEnemy(event: EnemyEvent): void {
    if (event.type === 'damageDealt') this.#damage.add(event);
    else if (event.type === 'enemyHit') this.#enemies.hit(event.enemy);
    else if (event.type === 'shieldHit') this.#enemies.block(event.enemy, this.#runner.state.tick);
    else {
      scatterBones(this, event);
      this.#hud.kill(event, this.#runner.state, this.#runner.content);
    }
  }

  #eat({ playerId, slot }: Extract<SimulationEvent, { type: 'pieceEaten' }>): void {
    const { tick } = this.#runner.state;
    this.#players.get(playerId)?.bite(tick);
    this.#signs.show(playerId, this.#texts.text('piece.eaten'), { tick, shout: true });
    this.#hud.eat(playerId, slot, tick);
  }
}
