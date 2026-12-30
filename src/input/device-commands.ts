import { vectorLength, type Vector } from '../core/math/vector';
import { secondsToTicks } from '../core/simulation-constants';
import type { PlayerId, SimulationCommand } from '../core/simulation/commands';
import type { PlayerState } from '../core/simulation/simulation-state';
import type { DeviceId, DeviceReading } from './device-reading';

/** Cuánto hay que mantener el botón para irse: así no se va nadie por un toque. */
const LEAVE_TICKS = secondsToTicks(1);

const PLACES: readonly PlayerId[] = [0, 1, 2, 3];

type PlacedPlayer = Pick<PlayerState, 'id' | 'position' | 'height'>;

/** Cómo se ve la partida en este momento: hace falta para apuntar con el mouse. */
export interface Placement {
  players: readonly PlacedPlayer[];
  /** Los lugares que manejan los bots: ningún dispositivo los toma. */
  bots?: readonly PlayerId[];
  /** Qué punto de la sala se ve en la esquina de arriba a la izquierda de la pantalla. */
  camera: Vector;
  /** A cuánto de los pies sale el tiro. */
  handHeight: number;
}

function aimOf({ aim, pointer }: DeviceReading, playerId: PlayerId, placement: Placement): Vector {
  const { players, camera, handHeight } = placement;
  const player = players.find(({ id }) => id === playerId);
  if (!pointer || !player) return aim;
  const offset = {
    x: pointer.x + camera.x - player.position.x,
    // Se apunta desde el arma, como se la ve: así el tiro pasa justo por el puntero.
    y: pointer.y + camera.y - (player.position.y - player.height - handHeight),
  };
  const length = vectorLength(offset);
  return length === 0 ? aim : { x: offset.x / length, y: offset.y / length };
}

function controlOf(
  reading: DeviceReading,
  playerId: PlayerId,
  { joining, placement }: { joining: boolean; placement: Placement },
): SimulationCommand {
  const { move, jump, shoot } = reading;
  return {
    ...{ type: 'control', playerId, move, aim: aimOf(reading, playerId, placement), jump, shoot },
    // El botón con el que se suma no cambia además de arma, ni la tira, ni marca.
    swap: joining ? null : reading.swap,
    throw: !joining && reading.throw,
    replace: !joining && reading.replace,
    mark: !joining && reading.mark,
  };
}

/** Recuerda qué dispositivo maneja a cada jugador y convierte lo que hacen en acciones. */
export class DeviceCommands {
  readonly #owners = new Map<DeviceId, PlayerId>();
  /** El último lugar de cada uno: si se fue y vuelve, recupera el suyo. */
  readonly #lastPlaces = new Map<DeviceId, PlayerId>();
  /** Cuántas lecturas seguidas lleva apretando irse. */
  readonly #holding = new Map<DeviceId, number>();
  /** Los que todavía no soltaron el botón con el que entraron o se fueron: hasta entonces no cuenta. */
  readonly #locked = new Set<DeviceId>();

  /** De 0 a 1, cuánto le falta a cada jugador que está por irse. */
  get leaving(): ReadonlyMap<PlayerId, number> {
    const parts = [...this.#holding].flatMap(([device, ticks]): [PlayerId, number][] => {
      const playerId = this.#owners.get(device);
      return playerId === undefined ? [] : [[playerId, ticks / LEAVE_TICKS]];
    });
    return new Map(parts);
  }

  read(readings: readonly DeviceReading[], placement: Placement): SimulationCommand[] {
    const commands: SimulationCommand[] = [];
    commands.push(...this.#dropDisconnected(readings));
    for (const reading of readings) {
      if (!reading.pressed && !reading.leave) this.#locked.delete(reading.device);
      let playerId = this.#owners.get(reading.device);
      const joining = playerId === undefined;
      if (playerId === undefined) {
        playerId =
          reading.pressed && !this.#locked.has(reading.device)
            ? this.#takePlace(reading.device, placement)
            : undefined;
        if (playerId === undefined) continue;
        commands.push({ type: 'join', playerId });
      }
      if (this.#holdsLeave(reading)) {
        commands.push(this.#release(reading.device, playerId));
        continue;
      }
      commands.push(controlOf(reading, playerId, { joining, placement }));
    }
    return commands;
  }

  /** Un mando sin batería o desenchufado es alguien que se fue. */
  #dropDisconnected(readings: readonly DeviceReading[]): SimulationCommand[] {
    const connected = new Set(readings.map(({ device }) => device));
    const gone = [...this.#owners].filter(([device]) => !connected.has(device));
    return gone.map(([device, playerId]) => this.#release(device, playerId));
  }

  /** Cuenta esta lectura, y dice si ya lo mantuvo lo suficiente. */
  #holdsLeave({ device, leave }: DeviceReading): boolean {
    if (!leave || this.#locked.has(device)) {
      this.#holding.delete(device);
      return false;
    }
    const ticks = (this.#holding.get(device) ?? 0) + 1;
    this.#holding.set(device, ticks);
    return ticks >= LEAVE_TICKS;
  }

  #release(device: DeviceId, playerId: PlayerId): SimulationCommand {
    this.#owners.delete(device);
    this.#holding.delete(device);
    this.#locked.add(device);
    return { type: 'leave', playerId };
  }

  /** El suyo de antes, o uno que nadie haya dejado guardado, o cualquiera libre. */
  #takePlace(device: DeviceId, { bots = [] }: Placement): PlayerId | undefined {
    const taken = new Set([...this.#owners.values(), ...bots]);
    const free = PLACES.filter((id) => !taken.has(id));
    const last = this.#lastPlaces.get(device);
    const left = new Set(this.#lastPlaces.values());
    const place = free.find((id) => id === last) ?? free.find((id) => !left.has(id)) ?? free[0];
    if (place === undefined) return undefined;
    this.#owners.set(device, place);
    this.#lastPlaces.set(device, place);
    this.#locked.add(device);
    return place;
  }
}
