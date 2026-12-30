import Phaser from 'phaser';
import type { Room } from '../../core/content/room-schema';
import { contentFiles, type GameContent } from '../../core/content/schemas';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { levelOf } from '../../core/streak/streak';
import { slotToFill } from '../../core/simulation/weapons/keep-piece';
import { TICKS_PER_SECOND } from '../../core/simulation-constants';
import type { BotPlayers } from '../../input/bot-players';
import type { SimulationRunner } from '../loop/simulation-runner';
import { ambience } from '../ambience/ambience';
import { comfort } from '../effects/comfort';
import { soundOptions } from '../sound/sound-options';
import { loadRooms } from '../content/load-content';
import { BuildFields } from './build-fields';
import { CollisionView } from './collision-view';
import { contentNumbers, withNumber } from './content-numbers';
import { element } from './element';
import { Recording } from './recording';
import { REPLAY_SAVED, SAVE_REPLAY, type ReplaySaved } from './replay-messages';
import { ROOMS_CHANGED, type RoomsChanged } from './room-messages';

/** Carga lo que falte y dibuja la sala. */
type ShowRoom = (room: Room) => Promise<void>;

interface Tested {
  runner: SimulationRunner;
  bots: BotPlayers;
  showRoom: ShowRoom;
}

const STYLE = `
  .debug { position: fixed; top: 8px; right: 8px; width: 240px; padding: 8px;
    box-sizing: content-box; max-height: calc(100vh - 34px); overflow-y: auto; color: #eee;
    background: #111c; font: 12px/1.5 system-ui; border: 1px solid #555; }
  .debug summary { cursor: pointer; }
  .debug button { width: 100%; margin-top: 4px; }
  .debug label { display: flex; justify-content: space-between; margin-top: 4px; }
  .debug input[type='number'] { width: 80px; }
  .debug .build { display: grid; grid-template-columns: 7ch repeat(3, 1fr); gap: 2px 4px;
    margin-top: 4px; }
  .debug .build select { min-width: 0; padding: 0; font-size: 11px; }
  .debug output { display: block; margin-top: 4px; white-space: pre-wrap; }
`;

// El juego ignora las teclas de función, así que ninguna de estas suma a un jugador.
const PAUSE_KEY = 'F8';
const STEP_KEY = 'F9';
const SAVE_TIMEOUT_MS = 5000;

function describeSaved(saved: ReplaySaved): string {
  if ('error' in saved) return `No se guardó. ${saved.error}`;
  const result =
    saved.divergedAt === null
      ? `Node la repitió idéntica: ${saved.steps} pasos.`
      : `OJO: en Node se separa en el paso ${saved.divergedAt} de ${saved.steps}.`;
  return `Guardada en ${saved.file}\n${result}`;
}

/** Hasta que tenga su lugar en la pantalla. */
function describeStreak({ streak: { kills, left } }: PlayerState, content: GameContent): string {
  const level = levelOf(kills, content);
  if (level === null) return 'Streak: 0';
  return `Streak: ${level}, ${kills} bajas, ${(left / TICKS_PER_SECOND).toFixed(1)} s`;
}

function describePlayer(player: PlayerState, content: GameContent): string {
  const { id, health, weapons, active } = player;
  const weapon = weapons[active];
  const held = weapon ? `${active} ${weapon.shots}` : 'sin arma';
  const condition = health > 0 ? `${Math.ceil(health)} de vida` : 'caído';
  const life = `J${id + 1}: ${condition} · ${held}\n  ${describeStreak(player, content)}`;
  const marked = weapon?.pieces[weapon.marked ?? -1];
  if (marked === undefined) return life;
  return `${life}\n  marcada: ${marked} → slot ${slotToFill(player) + 1}`;
}

/** De 0 a 1. No es parte de la partida: no empieza otra grabación. */
function optionField<Field extends string>(
  label: string,
  options: Pick<Record<Field, number>, Field>,
  field: Field,
): HTMLElement {
  const input = element('input', { type: 'range', min: '0', max: '1', step: '0.05' });
  input.value = String(options[field]);
  input.oninput = () => {
    options[field] = input.valueAsNumber;
  };
  return element('label', {}, label, input);
}

type WaveKinds = GameContent['waves']['kinds'];

/** Panel para probar la partida. Solo existe en desarrollo, y se va solo al cerrar la escena. */
class DebugPanel {
  readonly #runner: SimulationRunner;
  readonly #recording: Recording;
  readonly #collisions: CollisionView;
  readonly #listeners = new AbortController();
  readonly #pauseButton = element('button', {
    onclick: () => {
      this.#togglePause();
    },
  });
  readonly #stepButton = element('button', {
    textContent: `Avanzar un paso (${STEP_KEY})`,
    onclick: () => {
      this.#runner.requestStep();
    },
  });
  readonly #status = element('output');
  readonly #message = element('output');
  readonly #builds: BuildFields;
  readonly #root: HTMLElement;
  readonly #showRoom: ShowRoom;
  readonly #bots: BotPlayers;
  /** Los que venían antes de apagarlos. */
  #waveKinds: WaveKinds;
  #saveTimeout: number | undefined;
  #rooms = loadRooms();
  #roomFile: string = contentFiles.room.file;

  constructor(scene: Phaser.Scene, { runner, bots, showRoom }: Tested) {
    this.#runner = runner;
    this.#bots = bots;
    this.#showRoom = showRoom;
    this.#waveKinds = runner.content.waves.kinds;
    this.#recording = new Recording(runner);
    this.#collisions = new CollisionView(scene, runner);
    this.#builds = new BuildFields((id, loadout) => {
      this.#recording.changeLoadout(id, loadout);
      this.#message.textContent = `Cambió la build de J${id + 1}, con las armas cargadas. Empezó otra grabación.`;
    });
    this.#root = this.#build();
    document.body.append(this.#root);
    this.#listen();
  }

  update(): void {
    const { paused, state } = this.#runner;
    const seconds = (this.#recording.steps / TICKS_PER_SECOND).toFixed(1);
    this.#pauseButton.textContent = `${paused ? 'Seguir' : 'Pausar'} (${PAUSE_KEY})`;
    this.#stepButton.disabled = !paused;
    const lives = state.players.map((player) => describePlayer(player, this.#runner.content));
    const { wave, alive } = state.enemies;
    const fight = `Oleada ${wave} · quedan ${alive.length}`;
    this.#status.textContent = [`Paso ${state.tick} · grabados ${seconds} s`, fight, ...lives].join(
      '\n',
    );
    this.#builds.update(state.players, this.#runner.content);
    this.#collisions.update();
  }

  dispose(): void {
    this.#listeners.abort();
    window.clearTimeout(this.#saveTimeout);
    import.meta.hot?.off(REPLAY_SAVED, this.#onSaved);
    import.meta.hot?.off(ROOMS_CHANGED, this.#onRoomsChanged);
    this.#root.remove();
  }

  #build(): HTMLElement {
    const collisions = element('input', {
      type: 'checkbox',
      onchange: () => {
        this.#collisions.visible = collisions.checked;
      },
    });
    const enemies = element('input', {
      type: 'checkbox',
      checked: Object.values(this.#waveKinds).some(({ most }) => most > 0),
      onchange: () => {
        this.#toggleEnemies(enemies.checked);
      },
    });
    return element(
      'details',
      { className: 'debug', open: true },
      element('style', { textContent: STYLE }),
      element('summary', { textContent: 'Depuración' }),
      this.#status,
      this.#pauseButton,
      this.#stepButton,
      ...this.#botButtons(),
      this.#roomField(),
      element('label', {}, 'Ver colisiones', collisions),
      element('label', {}, 'Enemigos', enemies),
      optionField('Sacudida', comfort, 'shake'),
      optionField('Destellos', comfort, 'flash'),
      optionField('Luz de la sala', ambience, 'light'),
      optionField('Volumen', soundOptions, 'volume'),
      this.#builds.root,
      ...contentNumbers(this.#runner.content).map(({ path }) => this.#numberField(path)),
      element('button', {
        textContent: 'Empezar otra grabación',
        onclick: () => {
          this.#recording.restart();
          this.#message.textContent = 'Grabando desde acá.';
        },
      }),
      element('button', {
        textContent: 'Guardar la partida',
        onclick: () => {
          this.#save();
        },
      }),
      this.#message,
    );
  }

  /** Los bots entran con acciones, como cualquiera: la grabación sigue. */
  #botButtons(): HTMLElement[] {
    const add = element('button', {
      textContent: 'Sumar un bot',
      onclick: () => {
        const id = this.#bots.add(this.#runner.state);
        this.#message.textContent =
          id === null ? 'No queda lugar para otro bot.' : `J${id + 1} es un bot.`;
      },
    });
    const remove = element('button', {
      textContent: 'Sacar un bot',
      onclick: () => {
        const id = this.#bots.remove();
        this.#message.textContent = id === null ? 'No hay ningún bot.' : `Se fue J${id + 1}.`;
      },
    });
    return [add, remove];
  }

  #roomField(): HTMLElement {
    const nameOf = (file: string) => file.replace(/^salas\/|\.tmj$/g, '');
    const options = Object.keys(this.#rooms).map((file) =>
      element('option', { value: file, textContent: nameOf(file) }),
    );
    const select = element(
      'select',
      {
        onchange: () => {
          select.blur();
          this.#roomFile = select.value;
          this.#announce(this.#enterRoom());
        },
      },
      ...options,
    );
    select.value = this.#roomFile;
    return element('label', {}, 'Sala', select);
  }

  #numberField(path: string): HTMLElement {
    const currentValue = () =>
      contentNumbers(this.#runner.content).find((number) => number.path === path)?.value ?? 0;
    const input = element('input', {
      type: 'number',
      step: 'any',
      value: String(currentValue()),
      onchange: () => {
        try {
          const content = withNumber(this.#runner.content, path, input.valueAsNumber);
          this.#recording.changeContent(content);
          this.#message.textContent = `${path} = ${currentValue()}. Empezó otra grabación.`;
        } catch (error) {
          this.#message.textContent = error instanceof Error ? error.message : String(error);
        }
        input.value = String(currentValue());
      },
    });
    return element('label', {}, path, input);
  }

  /** Al apagarlas se van también las que ya están. */
  #toggleEnemies(on: boolean): void {
    const { content } = this.#runner;
    const { waves } = content;
    if (!on) {
      this.#waveKinds = waves.kinds;
      this.#runner.removeEnemies();
    }
    const none = Object.fromEntries(
      Object.entries(waves.kinds).map(([kind, numbers]) => [kind, { ...numbers, most: 0 }]),
    );
    const kinds = on ? this.#waveKinds : none;
    this.#recording.changeContent({ ...content, waves: { ...waves, kinds } });
    this.#message.textContent = `${on ? 'Vuelven' : 'Se fueron'} los enemigos. Empezó otra grabación.`;
  }

  #listen(): void {
    const { signal } = this.#listeners;
    import.meta.hot?.on(REPLAY_SAVED, this.#onSaved);
    import.meta.hot?.on(ROOMS_CHANGED, this.#onRoomsChanged);
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.code !== PAUSE_KEY && event.code !== STEP_KEY) return;
        event.preventDefault();
        if (event.code === PAUSE_KEY && !event.repeat) this.#togglePause();
        if (event.code === STEP_KEY) this.#runner.requestStep();
      },
      { signal },
    );
    // Escribir un número o elegir una pieza no tiene que sumar ni mover a nadie.
    this.#root.addEventListener('keydown', (event) => {
      const { target } = event;
      const inField = target instanceof HTMLInputElement || target instanceof HTMLSelectElement;
      if (!inField || /^F\d+$/.test(event.code)) return;
      event.stopPropagation();
      if (event.code === 'Enter') target.blur();
    });
    // Un botón con el foco se volvería a apretar con el espacio, y un campo se quedaría con WASD.
    window.addEventListener(
      'mouseup',
      ({ target }) => {
        const inField =
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLInputElement && target.type === 'number');
        if (!inField && document.activeElement instanceof HTMLElement)
          document.activeElement.blur();
      },
      { signal },
    );
  }

  #togglePause(): void {
    this.#runner.paused = !this.#runner.paused;
  }

  #save(): void {
    if (this.#recording.steps === 0) {
      this.#message.textContent = 'Todavía no hay nada grabado.';
      return;
    }
    this.#message.textContent = 'Guardando…';
    window.clearTimeout(this.#saveTimeout);
    // Si el servidor no recargó bien su configuración, nadie recibe el mensaje y nadie avisa.
    this.#saveTimeout = window.setTimeout(() => {
      this.#message.textContent =
        'El servidor no contestó. Cerralo en la terminal, corré `npm run dev` y grabá de nuevo.';
    }, SAVE_TIMEOUT_MS);
    import.meta.hot?.send(SAVE_REPLAY, this.#recording.replay);
  }

  readonly #onSaved = (saved: ReplaySaved): void => {
    window.clearTimeout(this.#saveTimeout);
    this.#message.textContent = describeSaved(saved);
  };

  readonly #onRoomsChanged = (change: RoomsChanged): void => {
    const message =
      'error' in change ? Promise.reject(new Error(change.error)) : this.#changeRoom(change.rooms);
    this.#announce(message);
  };

  #announce(message: Promise<string>): void {
    message.then(
      (text) => (this.#message.textContent = text),
      (error: unknown) => {
        const reason = error instanceof Error ? error.message : String(error);
        this.#message.textContent = `Sigue la sala anterior. ${reason}`;
      },
    );
  }

  /** Todos aparecen en la sala elegida. */
  async #enterRoom(): Promise<string> {
    const room = this.#chosenRoom();
    await this.#showRoom(room);
    this.#runner.enterRoom(room);
    this.#recording.restart();
    return `Estás en ${this.#roomFile}. Empezó otra grabación.`;
  }

  #chosenRoom(): Room {
    const room = this.#rooms[this.#roomFile];
    if (!room) throw new Error(`Falta content/${this.#roomFile}.`);
    return room;
  }

  /** La partida sigue: solo cambia la sala, y empieza otra grabación. */
  async #changeRoom(rooms: Record<string, Room>): Promise<string> {
    this.#rooms = rooms;
    const room = this.#chosenRoom();
    await this.#showRoom(room);
    this.#runner.changeRoom(room);
    this.#recording.restart();
    return `Sala actualizada: ${this.#roomFile}. Empezó otra grabación.`;
  }
}

export function attachDebugPanel(scene: Phaser.Scene, tested: Tested): void {
  const panel = new DebugPanel(scene, tested);
  const update = () => {
    panel.update();
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, update);
    panel.dispose();
  });
}
