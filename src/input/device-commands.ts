import { vectorLength, type Vector } from '../core/math/vector';
import type { PlayerId, SimulationCommand } from '../core/simulation/commands';
import type { PlayerState } from '../core/simulation/simulation-state';
import type { DeviceId, DeviceReading } from './device-reading';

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

/** Recuerda qué dispositivo maneja a cada jugador y convierte lo que hacen en acciones. */
export class DeviceCommands {
  readonly #owners = new Map<DeviceId, PlayerId>();

  read(readings: readonly DeviceReading[], placement: Placement): SimulationCommand[] {
    const commands: SimulationCommand[] = [];
    for (const reading of readings) {
      let playerId = this.#owners.get(reading.device);
      const joining = playerId === undefined;
      if (playerId === undefined) {
        playerId = reading.pressed ? this.#takePlace(reading.device, placement) : undefined;
        if (playerId === undefined) continue;
        commands.push({ type: 'join', playerId });
      }
      commands.push({
        type: 'control',
        playerId,
        move: reading.move,
        aim: aimOf(reading, playerId, placement),
        jump: reading.jump,
        shoot: reading.shoot,
        // El botón con el que se suma no cambia además de arma, ni la tira, ni marca.
        swap: joining ? null : reading.swap,
        throw: !joining && reading.throw,
        replace: !joining && reading.replace,
        mark: !joining && reading.mark,
      });
    }
    return commands;
  }

  #takePlace(device: DeviceId, { bots = [] }: Placement): PlayerId | undefined {
    const taken = new Set([...this.#owners.values(), ...bots]);
    const place = PLACES.find((id) => !taken.has(id));
    if (place !== undefined) this.#owners.set(device, place);
    return place;
  }
}
