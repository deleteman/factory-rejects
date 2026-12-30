import type { PlannedProjectile } from '../chain/chain';
import type { ChassisName, CorrosionContent, PuddleSize } from '../content/schemas';
import type { Vector } from '../math/vector';
import { createRandom, type RandomState } from '../random/random';
import type { PlayerId } from './commands';

/**
 * En qué parte del salto está. `ticks` cuenta los pasos desde que empezó esa parte, y `from` es la
 * altura desde donde saltó o cayó. `falling` es bajar caminando: no termina en un aterrizaje lento.
 */
export type PlayerMotion =
  | { type: 'grounded' }
  | { type: 'airborne'; ticks: number; from: number }
  | { type: 'falling'; ticks: number; from: number }
  | { type: 'landing'; ticks: number };

export interface WeaponState {
  /** En el orden en que se ejecutan. */
  pieces: string[];
  /** Cuántos tiros le quedan. */
  shots: number;
  /** Cuántos pasos faltan para que pueda volver a disparar. */
  cooldown: number;
  /** El lugar de la pieza que se conserva al tirarla. `null` si no hay ninguna marcada. */
  marked: number | null;
}

export interface PlayerState {
  id: PlayerId;
  /** Centro del cuerpo, en los pies. */
  position: Vector;
  /** A cuántos píxeles del piso está, parado en una plataforma o en el aire. */
  height: number;
  motion: PlayerMotion;
  /** Hacia dónde mira, con largo 1. */
  facing: Vector;
  /** En cero, está caído. */
  health: number;
  /** Cuántos pasos faltan para que lo puedan volver a lastimar. */
  safeTicks: number;
  /** Cuántos pasos faltan para que lo lastime cualquier cosa, también un charco: recién volvió. */
  guardTicks: number;
  /** Cuántas veces cayó en esta sala: cada una alarga la espera. */
  falls: number;
  /**
   * Mientras no está en la sala: cuántos pasos faltan para que caiga del cielo, y dónde. `arriving` es
   * con cuánta vida llega el que se acaba de sumar o quedó trabado: no estuvo tirado, y cae sin pegar. Es `null`
   * en el que cayó peleando.
   */
  comeback: { left: number; mark: Vector; arriving: number | null } | null;
  /** Hace cuántos pasos que el grupo tira de él y algo no lo deja pasar. */
  stuckTicks: number;
  /** Lo que le falta recorrer de un empujón. */
  push: Vector;
  /** Los slots fijos, que valen para todas las armas. `null` es uno vacío. */
  slots: (string | null)[];
  /** El que se reemplaza cuando no queda ninguno vacío. */
  nextSlot: number;
  /** Una por chasis. `null` es la que no tiene. */
  weapons: Record<ChassisName, WeaponState | null>;
  /** La que lleva en la mano. Si no tiene ninguna, el lugar de la última. */
  active: ChassisName;
  /** Cuántos pasos lleva sin ninguna arma, y sin que le haya caído otra. */
  unarmedTicks: number;
  /** Sus bajas seguidas, y cuántos pasos quedan para la próxima. */
  streak: { kills: number; left: number };
}

export interface BulletState {
  /** El punto del piso que tiene debajo: con eso choca. */
  position: Vector;
  /**
   * A cuántos píxeles del piso estaba quien disparó. No cambia en el vuelo: en la pantalla el tiro va
   * derecho a donde se apuntó.
   */
  height: number;
  /** En píxeles por segundo. */
  velocity: Vector;
  /** Si se hizo desde arriba de algo: pasa por encima de las coberturas. */
  overCovers: boolean;
  /** Si se hizo desde arriba o en un salto: pasa por encima de las plataformas. */
  overPlatforms: boolean;
  damage: number;
  /** Lo que ocupa para pegarle a un enemigo. */
  radius: number;
  /** Cuánto corre a los enemigos a los que les pega. */
  knockback: number;
  /** Lo que le deja a los enemigos a los que les pega. */
  corrosion: CorrosionContent | null;
  /** Si sigue de largo después de pegarle a un enemigo. */
  pierces: boolean;
  /** Los enemigos que atravesó desde el último rebote: no les vuelve a pegar hasta el próximo. */
  hits: number[];
  /** Si ya le pegó a alguno: On Hit actúa solo la primera vez. */
  hasHit: boolean;
  /** A cuántos píxeles busca enemigos para doblar hacia ellos. En cero, no busca. */
  homingRange: number;
  /** Cuántos grados por segundo puede doblar. */
  homingTurn: number;
  /** Cuántas veces más puede rebotar. */
  bounces: number;
  /** De qué disparo es, y qué paso de su plan. */
  shot: number;
  step: number;
  /** El enemigo del que salió, hasta que termina de atravesarlo: mientras tanto no le pega. */
  leaving: number | null;
}

/** Una ejecución de la cadena que todavía tiene tiros volando, o ácido en algún enemigo. */
export interface ShotState {
  /** No se repite en toda la partida. */
  id: number;
  playerId: PlayerId;
  /** La de su chasis, para cada golpe a un enemigo. */
  critChance: number;
  /** Si es de un arma tirada: los escudos no la frenan. */
  ignoresShields: boolean;
  /** Lo que se dispara, y lo que sale después al pegar o al matar. */
  plan: PlannedProjectile[];
  /** Cuántos proyectiles más puede sacar, entre todos sus tiros. */
  executionsLeft: number;
}

/** Una cobertura que ya recibió algún tiro. */
export interface CoverState {
  /** Su lugar en la lista de coberturas de la sala. */
  index: number;
  /** En cero o menos, está rota, salvo que todavía arda. */
  health: number;
  /** Cuántos pasos faltan para que explote. `null` si no está encendida. */
  fuse: number | null;
  /** Quién lo encendió: lo que mate es suyo. `null` si fue un enemigo. */
  litBy: PlayerId | null;
}

/** `warning` es el aviso antes del brinco: se agacha y no camina. */
export type EnemyMotion =
  | { type: 'grounded' }
  | { type: 'warning'; ticks: number }
  | { type: 'airborne'; ticks: number; from: number }
  | { type: 'falling'; ticks: number; from: number };

/** El tiro que hizo un golpe: con eso se ejecuta lo que sigue en su cadena, aunque ya no exista. */
export interface HitSource extends Pick<
  BulletState,
  'shot' | 'step' | 'height' | 'overCovers' | 'overPlatforms'
> {
  /** Hacia dónde iba, con largo 1. */
  facing: Vector;
}

/** El ácido de un enemigo: pierde `damage` cada segundo. */
export interface CorrosionState {
  damage: number;
  bitesLeft: number;
  /** Cuántos pasos faltan para la próxima. */
  nextBite: number;
  /** El último tiro que la corroyó: si muere por esto, la baja es suya. */
  source: HitSource;
}

/** El arma de un enemigo que dispara. */
export interface EnemyGunState {
  /** Cuántos pasos faltan para que pueda apuntar. */
  cooldown: number;
  /** Cuántos pasos le quedan de aviso. `null` si no está apuntando. */
  aiming: number | null;
  /** Hacia qué lado del jugador camina entre un tiro y otro. */
  side: -1 | 1;
}

/** Una bala enemiga. Va lento, para que se la pueda esquivar, y la salta quien está más alto. */
export interface EnemyBulletState {
  /** El punto del piso que tiene debajo: con eso choca. */
  position: Vector;
  /** En píxeles por segundo. */
  velocity: Vector;
  height: number;
  /** De qué altura a qué altura va: sube o baja hasta donde pisaba su blanco. */
  from: number;
  to: number;
  /** A cuánto estaba el blanco, y cuánto voló. */
  reach: number;
  flown: number;
  /** Lo que recorre de golpe al salir: del cuerpo a la punta del arma. */
  muzzleDistance: number;
  /** Como en un tiro propio. */
  overCovers: boolean;
  overPlatforms: boolean;
  damage: number;
  radius: number;
  clearance: number;
}

export interface EnemyState {
  /** No se repite en toda la partida. */
  id: number;
  /** Su tipo, con el nombre que lleva en el contenido. */
  kind: string;
  /** Centro del cuerpo, en los pies. */
  position: Vector;
  height: number;
  motion: EnemyMotion;
  /** Hacia dónde mira, con largo 1. */
  facing: Vector;
  health: number;
  /** Lo que le falta recorrer de un empujón. Mientras tanto no camina. */
  push: Vector;
  corrosion: CorrosionState | null;
  /** `null` en los tipos que no disparan. */
  gun: EnemyGunState | null;
  /** En qué paso le sacó vida cada jugador por última vez. */
  hitBy: { playerId: PlayerId; at: number }[];
}

export interface EnemiesState {
  /** Los vivos, del más viejo al más nuevo. */
  alive: EnemyState[];
  /** El número del próximo. */
  nextId: number;
  /** La última que entró. En cero, todavía no vino ninguna. */
  wave: number;
  /** Hace cuántos pasos que quedan tan pocos que puede entrar la próxima. */
  waitedTicks: number;
}

/** Lo que dejó en el piso un enemigo que murió por ácido o por lava. */
export interface PuddleState {
  /** No se repite en toda la partida. */
  id: number;
  /** Su tipo, con el nombre que lleva en el contenido. */
  kind: string;
  size: PuddleSize;
  position: Vector;
  height: number;
  /** Hace cuántos pasos que está. */
  ticks: number;
  /** De quién es lo que lastima. `null` si no es de nadie. */
  by: PlayerId | null;
}

/** Algo que soltó un enemigo: salta, rebota y queda en el piso. */
export interface DroppedState {
  position: Vector;
  height: number;
  /** Hacia dónde se corre mientras rebota, en píxeles por segundo. */
  velocity: Vector;
  /** A cuánto sube, en píxeles por segundo. En cero, está quieto. */
  rise: number;
  /** Si ya tocó el piso alguna vez. Antes no se puede agarrar: así se lo ve caer. */
  landed: boolean;
}

/** Vida que nadie agarró todavía. */
export interface HealthDropState extends DroppedState {
  /** No se repite en toda la partida. */
  id: number;
  /** Hace cuántos pasos que tocó el piso. */
  ticks: number;
}

/** Un arma que cayó y nadie agarró todavía. */
export interface FloorWeaponState extends DroppedState {
  /** No se repite en toda la partida. */
  id: number;
  chassis: ChassisName;
  /** En el orden en que se ejecutan. */
  pieces: string[];
  shots: number;
  /** Si es la pistola básica de alguien, de quién. Cualquiera la puede agarrar. */
  basicOf: PlayerId | null;
}

/** Un arma tirada, que explota donde cae o contra lo primero que toca. */
export interface ThrownWeaponState {
  playerId: PlayerId;
  chassis: ChassisName;
  pieces: string[];
  /** Los slots fijos de quien la tiró, como estaban en ese momento. */
  slots: (string | null)[];
  shots: number;
  marked: number | null;
  /** El punto del piso que tiene debajo. */
  position: Vector;
  height: number;
  /** Hacia dónde va, con largo 1. */
  facing: Vector;
  /** Cuántos pasos lleva volando. */
  ticks: number;
  /** De qué altura a qué altura va, sin contar el arco. */
  from: number;
  to: number;
}

/** Una pieza marcada, que vuelve de la explosión a los slots fijos de quien la tiró. */
export interface KeptPieceState {
  playerId: PlayerId;
  piece: string;
  /** Dónde explotó su arma, y a qué altura. */
  from: Vector;
  height: number;
  /** Cuántos pasos lleva en camino. */
  ticks: number;
}

/** La partida entera. Son datos simples, que se pueden copiar, comparar y guardar. */
export interface SimulationState {
  tick: number;
  random: RandomState;
  /** En el orden en que se sumaron. */
  players: PlayerState[];
  /** Los que se fueron, como estaban: si vuelven antes de que termine la partida, siguen igual. */
  away: PlayerState[];
  /** Del más viejo al más nuevo. */
  bullets: BulletState[];
  shots: {
    active: ShotState[];
    /** El número del próximo. */
    nextId: number;
  };
  /** Solo las dañadas: las demás están enteras. */
  covers: CoverState[];
  enemies: EnemiesState;
  /** De la más vieja a la más nueva. */
  enemyBullets: EnemyBulletState[];
  puddles: {
    /** Del más viejo al más nuevo. */
    active: PuddleState[];
    /** El número del próximo. */
    nextId: number;
  };
  floorWeapons: {
    /** De la más vieja a la más nueva. */
    lying: FloorWeaponState[];
    /** El número de la próxima. */
    nextId: number;
    /** Lo que se juntó para la próxima que cae seguro, sumado entre todos los que están en pie. */
    waitedTicks: number;
  };
  healthDrops: {
    /** De la más vieja a la más nueva. */
    lying: HealthDropState[];
    /** El número de la próxima. */
    nextId: number;
  };
  /** En el orden en que se tiraron. */
  thrown: ThrownWeaponState[];
  /** En el orden en que salieron. */
  keptPieces: KeptPieceState[];
  /** Hace cuántos pasos que no queda nadie en pie. */
  allDownTicks: number;
}

export function createSimulation(seed: number): SimulationState {
  return {
    tick: 0,
    random: createRandom(seed),
    players: [],
    away: [],
    bullets: [],
    shots: { active: [], nextId: 0 },
    covers: [],
    enemies: { alive: [], nextId: 0, wave: 0, waitedTicks: 0 },
    enemyBullets: [],
    puddles: { active: [], nextId: 0 },
    floorWeapons: { lying: [], nextId: 0, waitedTicks: 0 },
    healthDrops: { lying: [], nextId: 0 },
    thrown: [],
    keptPieces: [],
    allDownTicks: 0,
  };
}
