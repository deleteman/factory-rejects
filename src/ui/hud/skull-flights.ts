import type { Vector } from '../../core/math/vector';
import type { PlayerId } from '../../core/simulation/commands';

/** Cuánto gira en su lugar antes de salir. Mientras, se le juntan las demás. */
const SPIN_TICKS = 18;
const FLY_TICKS = 34;
/** Las que salen hasta este paso, y así de cerca, son del mismo montón. */
const JOIN = { ticks: 10, distance: 120 };
const RISE = 16;
// Arranca despacio y llega rápido. Primero va de costado, y eso dobla el camino.
const EASE = { x: 1.5, y: 2.8 };

export interface NewSkull {
  playerId: PlayerId;
  /** En x2 y x3, para no tapar la pelea. */
  small: boolean;
  /** Dónde murió, en la sala. */
  from: Vector;
}

interface Flight extends NewSkull {
  startedAt: number;
  /** La primera es la que junta a las otras. */
  members: { from: Vector; joinedAt: number }[];
  /** Si suma al llegar. Las de una Streak que se cortó, no. */
  counts: boolean;
}

export interface ShownSkull {
  playerId: PlayerId;
  small: boolean;
  /** De dónde sale, en la sala. */
  at: Vector;
  /** Cuánto le falta para el panel: 0 mientras gira, 1 al llegar. */
  progress: number;
}

/** Dónde está una que hizo esa parte del camino. No se sale del rectángulo entre las dos puntas. */
export function flightPoint(start: Vector, end: Vector, progress: number): Vector {
  return {
    x: start.x + (end.x - start.x) * progress ** EASE.x,
    y: start.y + (end.y - start.y) * progress ** EASE.y,
  };
}

/** Las calaveras en camino a los paneles. Las que salen a la vez se juntan en una sola. */
export class SkullFlights {
  #flights: Flight[] = [];

  add(skulls: readonly NewSkull[], tick: number): void {
    for (const skull of skulls) {
      const member = { from: skull.from, joinedAt: tick };
      const near = this.#flights.find((flight) => canJoin(flight, skull, tick));
      if (near) near.members.push(member);
      else this.#flights.push({ ...skull, startedAt: tick, members: [member], counts: true });
    }
  }

  /** Cuántas bajas de ese jugador todavía no llegaron. */
  pending(playerId: PlayerId): number {
    return this.#flights
      .filter((flight) => flight.counts && flight.playerId === playerId)
      .reduce((total, { members }) => total + members.length, 0);
  }

  /** Su Streak se cortó. Las que venían llegan igual, pero no suman. */
  forget(playerId: PlayerId): void {
    for (const flight of this.#flights) if (flight.playerId === playerId) flight.counts = false;
  }

  /** Las que se ven en ese paso. Las que ya llegaron dejan de contar. */
  shown(tick: number): ShownSkull[] {
    this.#flights = this.#flights.filter(({ startedAt }) => tick < startedAt + TOTAL_TICKS);
    return this.#flights.flatMap((flight) => skullsOf(flight, tick));
  }

  clear(): void {
    this.#flights = [];
  }
}

const TOTAL_TICKS = SPIN_TICKS + FLY_TICKS;

function canJoin(flight: Flight, { playerId, from }: NewSkull, tick: number): boolean {
  return (
    flight.counts &&
    flight.playerId === playerId &&
    tick - flight.startedAt <= JOIN.ticks &&
    Math.hypot(from.x - flight.from.x, from.y - flight.from.y) <= JOIN.distance
  );
}

function skullsOf({ playerId, small, from, startedAt, members }: Flight, tick: number) {
  const flown = tick - startedAt - SPIN_TICKS;
  const lift = (joinedAt: number) => {
    // Salta y frena arriba.
    const left = 1 - Math.min(1, (tick - joinedAt) / JOIN.ticks);
    return RISE * (1 - left * left);
  };
  if (flown >= 0) {
    const at = { x: from.x, y: from.y - RISE };
    return [{ playerId, small, at, progress: flown / FLY_TICKS }];
  }
  return members.map((member): ShownSkull => {
    const waited = (tick - member.joinedAt) / (startedAt + SPIN_TICKS - member.joinedAt);
    const gathered = waited * waited;
    const at = {
      x: member.from.x + (from.x - member.from.x) * gathered,
      y: member.from.y + (from.y - member.from.y) * gathered - lift(member.joinedAt),
    };
    return { playerId, small, at, progress: 0 };
  });
}
