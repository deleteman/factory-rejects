import Phaser from 'phaser';
import type { Room } from '../../core/content/room-schema';
import type { GameContent } from '../../core/content/schemas';
import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';
import type { SimulationEvent } from '../../core/simulation/events';
import { isDown, standing } from '../../core/simulation/health';
import { Hud } from '../../ui/hud/hud';
import { PickupSigns } from '../../ui/pickup-signs';
import { loadTexts } from '../../ui/text/load-texts';
import { PlayerInput } from '../../input/player-input';
import { GroupCamera } from '../camera/group-camera';
import { attachDebugPanel } from '../debug/debug-panel';
import { SimulationRunner } from '../loop/simulation-runner';
import { BulletsView } from '../room/bullets-view';
import { scatterBones } from '../room/bones-view';
import { showExplosion } from '../room/explosions-view';
import { FloorWeaponsView } from '../room/floor-weapons-view';
import { ImpactsView } from '../room/impacts-view';
import { KeptPiecesView } from '../room/kept-pieces-view';
import { PlayerView } from '../room/player-view';
import { RatsView } from '../room/rats-view';
import { roomSprites, RoomView } from '../room/room-view';
import { ThrownWeaponsView } from '../room/thrown-weapons-view';
import type { SpriteLibrary } from '../sprites/sprite-library';

const SEED = 1;
/** Solo lo que se ve: el daño lo hacen los tiros que salen de ella. */
const WEAPON_BLAST_RADIUS = 30;

/** Los que solo muestran algo que pasa una vez y desaparece. */
type EffectEvent = Extract<SimulationEvent, { type: 'bulletHit' | 'explosion' | 'weaponExploded' }>;

function isEffect(event: SimulationEvent): event is EffectEvent {
  return ['bulletHit', 'explosion', 'weaponExploded'].includes(event.type);
}

type CoverEvent = Extract<SimulationEvent, { cover: number }>;

function isCoverChange(event: SimulationEvent): event is CoverEvent {
  return 'cover' in event;
}

export class RoomScene extends Phaser.Scene {
  #sprites!: SpriteLibrary;
  #content!: GameContent;
  #runner!: SimulationRunner;
  #camera!: GroupCamera;
  #bullets!: BulletsView;
  #rats!: RatsView;
  #floorWeapons!: FloorWeaponsView;
  #thrown!: ThrownWeaponsView;
  #keptPieces!: KeptPiecesView;
  #room!: RoomView;
  #impacts!: ImpactsView;
  #hud!: Hud;
  #pickupSigns!: PickupSigns;
  readonly #players = new Map<PlayerId, PlayerView>();

  constructor() {
    super('room');
  }

  init({ sprites, content }: { sprites: SpriteLibrary; content: GameContent }): void {
    this.#sprites = sprites;
    this.#content = content;
    this.#camera = new GroupCamera();
    this.#players.clear();
  }

  create(): void {
    const content = this.#content;
    const input = new PlayerInput(this.game.canvas);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.dispose();
    });
    this.#runner = new SimulationRunner({
      seed: SEED,
      content,
      readCommands: () => {
        // Se apunta a lo que muestra el último cuadro, que es lo que vio quien mueve el mouse.
        const { scrollX: x, scrollY: y } = this.cameras.main;
        const { state, content: current } = this.#runner;
        const { handHeight } = current.players;
        return input.readCommands({ players: state.players, camera: { x, y }, handHeight });
      },
    });
    this.#bullets = new BulletsView(this, this.#sprites);
    this.#rats = new RatsView(this, this.#sprites);
    this.#floorWeapons = new FloorWeaponsView(this, this.#sprites);
    this.#thrown = new ThrownWeaponsView(this, this.#sprites);
    this.#keptPieces = new KeptPiecesView(this, this.#sprites);
    this.#room = new RoomView(this, this.#sprites);
    this.#impacts = new ImpactsView(this, this.#sprites);
    const kit = { sprites: this.#sprites, texts: loadTexts(navigator.languages) };
    this.#hud = new Hud(this, kit);
    this.#pickupSigns = new PickupSigns(this, kit);
    this.#showRoom(content.room);
    if (!import.meta.env.DEV) return;
    attachDebugPanel(this, this.#runner, async (room) => {
      await this.#sprites.loadMissing(roomSprites(room));
      this.#showRoom(room);
    });
  }

  override update(): void {
    // El tiempo real del cuadro: el que Phaser pasa por parámetro viene suavizado.
    const elapsedMs = this.game.loop.rawDelta;
    for (const event of this.#runner.advance(elapsedMs)) this.#onEvent(event);
    const { tick, players, rats, floorWeapons, thrown, keptPieces } = this.#runner.state;
    const view = { tick, content: { ...this.#runner.content, room: this.#runner.room } };
    // Sigue a los que pelean. Si cayeron todos, los sigue encuadrando.
    const someoneStands = standing(players).length > 0;
    const positions: Vector[] = [];
    for (const player of players) {
      const position = this.#runner.drawPosition(player.id);
      if (!position) continue;
      if (!someoneStands || !isDown(player)) positions.push(position);
      this.#players.get(player.id)?.update(player, position, view);
    }
    this.#rats.update(rats.alive, view, (rat) => this.#runner.drawRat(rat));
    this.#floorWeapons.update(floorWeapons.lying, view, {
      weapon: (weapon) => this.#runner.drawWeapon(weapon),
      player: (id) => this.#runner.drawPosition(id),
    });
    this.#thrown.update(thrown, view.content, (weapon) => this.#runner.drawWeapon(weapon));
    this.#keptPieces.update(keptPieces, view.content, (id) => this.#runner.drawPosition(id));
    this.#bullets.update(this.#runner.state, view.content, (bullet) =>
      this.#runner.drawBullet(bullet),
    );
    const scroll = this.#follow(positions, elapsedMs);
    const { width, height } = this.cameras.main;
    this.#pickupSigns.update(tick, { ...scroll, width, height }, (id) =>
      this.#runner.drawPosition(id),
    );
    this.#hud.update(this.#runner.state, view.content, { scroll, elapsedMs });
  }

  /** Devuelve la esquina de la sala que se ve. */
  #follow(positions: readonly Vector[], elapsedMs: number): Vector {
    const { room } = this.#runner.content;
    const camera = this.cameras.main;
    // Antes de que se sume alguien, se ve dónde va a aparecer.
    const group = positions.length > 0 ? positions : room.playerSpawns;
    const scroll = this.#camera.update(group, { screen: camera, room }, elapsedMs);
    camera.setScroll(scroll.x, scroll.y);
    return scroll;
  }

  #showRoom(room: Room): void {
    this.#room.show(room, this.#runner.content.players.bodyRadius);
    this.#impacts.clear();
  }

  #onEvent(event: SimulationEvent): void {
    if (isEffect(event)) {
      this.#showEffect(event);
      return;
    }
    if (isCoverChange(event)) {
      this.#changeCover(event);
      return;
    }
    switch (event.type) {
      case 'playerJoined':
        this.#players.set(event.playerId, new PlayerView(this, this.#sprites, event.playerId));
        break;
      case 'playerHit':
      case 'playerDown':
        this.#players.get(event.playerId)?.hit(this.#runner.state.tick);
        break;
      case 'roomRestarted':
        this.#showRoom(this.#runner.content.room);
        break;
      case 'weaponPicked':
        this.#floorWeapons.pick(event.weapon, event.playerId, this.#runner.state.tick);
        this.#pickupSigns.show(event.playerId, event.chassis, this.#runner.state.tick);
        break;
      case 'pieceEaten':
        // El mordisco llega con la tarea 8. Hasta entonces, la pieza se ve en el panel.
        break;
      case 'ratHit':
        this.#rats.hit(event.rat);
        break;
      case 'ratKilled':
        scatterBones(this, event);
        break;
    }
  }

  #changeCover({ type, cover }: CoverEvent): void {
    if (type === 'coverHit') this.#room.hitCover(cover);
    else if (type === 'coverLit') this.#room.lightCover(cover);
    else this.#room.breakCover(cover);
  }

  #showEffect(event: EffectEvent): void {
    const { content } = this.#runner;
    if (event.type === 'bulletHit') this.#impacts.show(event, content);
    else {
      const { handHeight } = content.players;
      const radius = event.type === 'explosion' ? event.radius : WEAPON_BLAST_RADIUS;
      showExplosion(this, this.#sprites, { ...event, radius, handHeight });
    }
  }
}
