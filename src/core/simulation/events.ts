import type { ChassisName, StreakLevel } from '../content/schemas';
import type { Vector } from '../math/vector';
import type { PlayerId } from './commands';

/** Lo que pasó en un paso. Pantalla, sonido y estadísticas escuchan. */
export type SimulationEvent =
  | { type: 'playerJoined'; playerId: PlayerId }
  | { type: 'playerLeft'; playerId: PlayerId; position: Vector; height: number }
  /** El que quedó trabado fuera del encuadre: desaparece de ahí, y va a caer junto al grupo. */
  | { type: 'playerRescued'; playerId: PlayerId; position: Vector; height: number }
  /** El que se sumó con la pelea empezada ya cayó en la sala. */
  | { type: 'playerArrived'; playerId: PlayerId; position: Vector; height: number }
  | { type: 'playerHit'; playerId: PlayerId }
  /** Pisa un charco: le saca vida de a poco, muchas veces por segundo. */
  | { type: 'playerScalded'; playerId: PlayerId; kind: string }
  | { type: 'playerDown'; playerId: PlayerId }
  /** Un caído volvió del cielo. `radius` es hasta dónde les pega a los enemigos. */
  | {
      type: 'playerReturned';
      playerId: PlayerId;
      position: Vector;
      height: number;
      radius: number;
    }
  /** Todos vuelven a aparecer, y las coberturas están enteras. */
  | { type: 'roomRestarted' }
  /** `cover` es su lugar en la lista de coberturas de la sala. */
  | { type: 'coverHit'; cover: number }
  /** Un barril rojo que está por explotar. */
  | { type: 'coverLit'; cover: number }
  | { type: 'coverBroken'; cover: number }
  /** Un disparo, sin importar cuántos tiros soltó su cadena. */
  | { type: 'weaponFired'; playerId: PlayerId; chassis: ChassisName }
  /** Un arma salió volando: a propósito, por vacía o porque la reemplazaron. */
  | { type: 'weaponThrown'; playerId: PlayerId; chassis: ChassisName }
  /** Un tiro pegó contra algo. `size` es cuántas veces más grande que su pieza es. */
  | { type: 'bulletHit'; piece: string; position: Vector; height: number; size: number }
  /** Contada como un tiro: se ve a la altura de la mano de quien disparó. */
  | {
      type: 'explosion';
      position: Vector;
      height: number;
      radius: number;
      /** Si estalló en la punta del arma, de quién: sale pegada a su cuerpo, con cada disparo. */
      muzzleOf?: PlayerId;
    }
  /** `healed` es cuánto recuperó: menos que lo que cura, si le faltaba poco. */
  | { type: 'healthPicked'; playerId: PlayerId; healed: number }
  /** `weapon` es su número en el piso, donde ya no está. */
  | { type: 'weaponPicked'; playerId: PlayerId; weapon: number; chassis: ChassisName }
  /** Un arma tirada. `executions` es cuántas veces ejecutó su cadena: más cuanto más llena. */
  | {
      type: 'weaponExploded';
      playerId: PlayerId;
      chassis: ChassisName;
      executions: number;
      position: Vector;
      height: number;
    }
  /** La pieza marcada llegó a los slots fijos. `lost` es la que estaba ahí, si había una. */
  | { type: 'pieceEaten'; playerId: PlayerId; piece: string; slot: number; lost: string | null }
  | { type: 'enemyHit'; enemy: number }
  /** Un escudo frenó un golpe: no le sacó nada. */
  | { type: 'shieldHit'; enemy: number }
  | { type: 'puddleLeft'; kind: string; position: Vector; height: number }
  | { type: 'pressFell'; position: Vector }
  /** La primera es la 1. */
  | { type: 'waveEntered'; wave: number }
  | { type: 'enemyFired'; enemy: number; kind: string }
  /** Cuánto le sacó un golpe a un enemigo. Llega antes que `enemyHit` o `enemyKilled`. */
  | {
      type: 'damageDealt';
      /** De quién fue. `null` si no es de nadie, como el de un barril que encendió un enemigo. */
      playerId: PlayerId | null;
      enemy: number;
      kind: string;
      damage: number;
      critical: boolean;
      /** Si es de la explosión de un barril. */
      barrel: boolean;
      /** Dónde estaba parado: si murió, ya no está en el estado. */
      position: Vector;
      height: number;
    }
  /** Ya no está en el estado: acá va lo que hace falta para mostrar sus huesos. */
  | {
      type: 'enemyKilled';
      enemy: number;
      kind: string;
      position: Vector;
      height: number;
      cause: 'shot' | 'crushed';
      /** A quiénes les suma: quien lo remató, y los que le pegaron hace poco. */
      killers: PlayerId[];
    }
  | { type: 'streakRaised'; playerId: PlayerId; level: StreakLevel }
  /** `lost` es el nivel que tenía, y `level`, en el que quedó. `null` si perdió todo. */
  | { type: 'streakCut'; playerId: PlayerId; lost: StreakLevel; level: StreakLevel | null };
