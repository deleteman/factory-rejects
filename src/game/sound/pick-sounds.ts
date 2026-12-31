import type { SimulationEvent } from '../../core/simulation/events';

export const SOUND_NAMES = [
  'disparo-pistol',
  'disparo-smg',
  'disparo-cannon',
  'disparo-enemigo',
  'golpe',
  'critico',
  'escudo',
  'explosion',
  'explosion-arma',
  'mecha',
  'oleada',
  'charco',
  'prensa',
  'quemadura',
  'cobertura-rota',
  'muere-rat',
  'jugador-golpeado',
  'jugador-caido',
  'sumarse',
  'agarrar',
  'curarse',
  'tirar',
  'comer',
  'streak-sube',
  'streak-se-corta',
  'paso',
  'caida',
] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

/** Un tipo de evento nuevo no compila hasta decidir acá cómo suena, o que no suena. */
type HasItsOwnRule = 'weaponFired' | 'damageDealt' | 'streakRaised' | 'streakCut';
const SOUND_OF: Readonly<
  Record<Exclude<SimulationEvent['type'], HasItsOwnRule>, SoundName | null>
> = {
  weaponThrown: 'tirar',
  weaponPicked: 'agarrar',
  healthPicked: 'curarse',
  weaponExploded: 'explosion-arma',
  pieceEaten: 'comer',
  bulletHit: 'golpe',
  explosion: 'explosion',
  coverLit: 'mecha',
  coverBroken: 'cobertura-rota',
  waveEntered: 'oleada',
  enemyFired: 'disparo-enemigo',
  shieldHit: 'escudo',
  enemyKilled: 'muere-rat',
  playerJoined: 'sumarse',
  playerHit: 'jugador-golpeado',
  playerDown: 'jugador-caido',
  playerScalded: 'quemadura',
  // Provisorio: es el de un Blast, hasta que tenga el suyo.
  playerReturned: 'explosion',
  // Falta uno propio.
  playerLeft: null,
  playerRescued: null,
  // Ya sonó al apretar el botón: acá solo pisa.
  playerArrived: 'caida',
  puddleLeft: 'charco',
  pressFell: 'prensa',
  // El tiro que las daña ya suena como golpe.
  coverHit: null,
  enemyHit: null,
  // Llega un paso después de la última caída, que ya suena.
  roomRestarted: null,
};

export function soundOf(event: SimulationEvent): SoundName | null {
  if (event.type === 'weaponFired') return `disparo-${event.chassis}`;
  // El golpe común ya suena con el tiro o la explosión que lo hizo.
  if (event.type === 'damageDealt') return event.critical ? 'critico' : null;
  // Una Streak en x1 empieza y se corta con cada baja suelta: sonaría todo el tiempo.
  if (event.type === 'streakRaised') return event.level === 'x1' ? null : 'streak-sube';
  if (event.type === 'streakCut') return event.lost === 'x1' ? null : 'streak-se-corta';
  return SOUND_OF[event.type];
}

/** La tirada más débil se oye a la mitad que la de un arma llena. */
const WEAKEST_THROW = 0.5;

/** Lo que puede sonar en un cuadro. */
export interface Heard {
  events: readonly SimulationEvent[];
  /** Los pies de los jugadores: no son eventos, salen de lo que se ve. */
  feet: readonly SoundName[];
  /** Cuántas veces ejecuta su cadena un arma llena al explotar. */
  most: number;
}

/** De 0 a 1. */
function loudnessOf(event: SimulationEvent, most: number): number {
  if (event.type !== 'weaponExploded') return 1;
  return WEAKEST_THROW + (1 - WEAKEST_THROW) * Math.min(1, event.executions / most);
}

/**
 * Qué suena en este cuadro, y qué tan fuerte. Lo mismo varias veces suena una sola, la más fuerte:
 * encimado no se distingue, y satura.
 */
export function pickSounds({ events, feet, most }: Heard): Map<SoundName, number> {
  const picked = new Map<SoundName, number>(feet.map((name) => [name, 1]));
  for (const event of events) {
    const name = soundOf(event);
    if (name) picked.set(name, Math.max(picked.get(name) ?? 0, loudnessOf(event, most)));
  }
  return picked;
}

/** No deja repetir un sonido antes de su espera: cuatro SMG a la vez serían un solo zumbido. */
export class SoundGaps {
  readonly #lastPlayed = new Map<SoundName, number>();

  /** Si puede sonar ahora. Si puede, cuenta como que sonó. */
  take(name: SoundName, { nowMs, gapMs }: { nowMs: number; gapMs: number }): boolean {
    const last = this.#lastPlayed.get(name);
    if (last !== undefined && nowMs - last < gapMs) return false;
    this.#lastPlayed.set(name, nowMs);
    return true;
  }
}
