import type { Vector } from '../core/math/vector';
import type { PlayerId } from '../core/simulation/commands';

/** Cuánto daño le hizo un jugador a un enemigo, y dónde se muestra. */
export interface Blow {
  /** `null` si no fue de nadie. */
  playerId: PlayerId | null;
  /** Si es de la explosión de un barril. */
  barrel: boolean;
  enemy: number;
  damage: number;
  critical: boolean;
  /** El medio del número. */
  at: Vector;
}

export type NumberStyle = 'normal' | 'critical' | 'barrel';

/**
 * Cuánto espera quieto desde el último golpe. Uno normal se suma mientras tanto. El de un barril
 * espera a que se vaya el fuego: antes no se lee.
 */
const HOLD: Readonly<Record<NumberStyle, number>> = { normal: 8, critical: 22, barrel: 28 };
/** Después sube cada vez más rápido, mientras se apaga. */
const LEAVE = { ticks: 26, height: 40 };
/** Dos críticos casi juntos son uno solo: los tiros de un mismo abanico, por ejemplo. */
const SAME_CRITICAL_TICKS = 4;
/** Cuánto tarda en correrse uno al que empujan. */
const SHOVE_TICKS = 7;
/** Con más no se lee ninguno. */
export const MAX_NEW_PER_FRAME = 12;
export const MAX_SHOWN = 32;
/** Lo que ocupa cada cifra. La del crítico, al doble. */
const DIGIT: Readonly<Record<NumberStyle, { width: number; height: number }>> = {
  normal: { width: 6, height: 9 },
  critical: { width: 16, height: 26 },
  barrel: { width: 8, height: 13 },
};
const GAP = 3;

interface Shove {
  at: number;
  by: number;
}

export interface DamageNumber {
  /** No se repite. */
  id: number;
  playerId: PlayerId | null;
  barrel: boolean;
  enemy: number;
  amount: number;
  critical: boolean;
  startedAt: number;
  changedAt: number;
  at: Vector;
  /** Los empujones que recibió, hacia los costados. */
  shoves: Shove[];
}

export function styleOf({
  critical,
  barrel,
}: Pick<DamageNumber, 'critical' | 'barrel'>): NumberStyle {
  if (critical) return 'critical';
  return barrel ? 'barrel' : 'normal';
}

/** Un daño nunca se muestra como cero. */
export function shownAmount({ amount }: Pick<DamageNumber, 'amount'>): number {
  return Math.max(1, Math.round(amount));
}

/** Los números que se ven. */
export class DamageNumbers {
  #shown: DamageNumber[] = [];
  #nextId = 0;

  /** Los golpes de un cuadro. Si no entran todos, van primero los críticos y los más fuertes. */
  add(blows: readonly Blow[], tick: number): void {
    const sorted = blows.toSorted(
      (one, other) => Number(other.critical) - Number(one.critical) || other.damage - one.damage,
    );
    let created = 0;
    for (const blow of sorted) {
      const existing = this.#shown.find((number) => canGrow(number, blow, tick));
      if (existing) {
        existing.amount += blow.damage;
        existing.changedAt = tick;
        existing.at = blow.at;
      } else if (created < MAX_NEW_PER_FRAME) {
        created++;
        this.#create(blow, tick);
      }
    }
    this.#shown = this.#shown.slice(-MAX_SHOWN);
  }

  /** Los que siguen a la vista en ese paso. */
  shown(tick: number): readonly DamageNumber[] {
    this.#shown = this.#shown.filter((number) => numberLook(number, tick) !== null);
    return this.#shown;
  }

  clear(): void {
    this.#shown = [];
  }

  #create({ playerId, barrel, enemy, damage: amount, critical, at }: Blow, tick: number): void {
    const number: DamageNumber = {
      ...{ id: this.#nextId++, playerId, barrel, enemy, amount, critical, at },
      ...{ startedAt: tick, changedAt: tick, shoves: [] },
    };
    const others = this.shown(tick);
    if (critical) shoveAside(number, others, tick);
    else number.at = { x: at.x + freeOffset(number, others, tick), y: at.y };
    this.#shown.push(number);
  }
}

/** Uno normal se suma mientras espera quieto. Un crítico, solo con los que pegan a la vez. */
function canGrow(number: DamageNumber, blow: Blow, tick: number): boolean {
  const { playerId, enemy, critical, startedAt, changedAt } = number;
  if (
    number.barrel !== blow.barrel ||
    playerId !== blow.playerId ||
    enemy !== blow.enemy ||
    critical !== blow.critical
  )
    return false;
  return critical
    ? tick - startedAt < SAME_CRITICAL_TICKS
    : tick - changedAt <= HOLD[styleOf(number)];
}

function sizeOf(number: DamageNumber): { width: number; height: number } {
  const { width, height } = DIGIT[styleOf(number)];
  return { width: width * String(shownAmount(number)).length, height };
}

/** Cuánto falta para que no se tapen, a lo ancho. Cero o menos si ya no se tocan. */
function overlap(one: DamageNumber, other: DamageNumber, tick: number): number {
  const [a, b] = [placeOf(one, tick), placeOf(other, tick)];
  const [size, otherSize] = [sizeOf(one), sizeOf(other)];
  if (Math.abs(a.y - b.y) >= (size.height + otherSize.height) / 2) return 0;
  return (size.width + otherSize.width) / 2 + GAP - Math.abs(a.x - b.x);
}

/** Los que tapa se corren para su lado, todos lo mismo: así siguen sin taparse entre ellos. */
function shoveAside(critical: DamageNumber, others: readonly DamageNumber[], tick: number): void {
  const touched = others
    .map((number) => ({ number, by: overlap(critical, number, tick) }))
    .filter(({ by }) => by > 0);
  // El que está justo atrás no tiene lado: se reparten.
  const sideOf = (number: DamageNumber) =>
    Math.sign(placeOf(number, tick).x - critical.at.x) || (number.id % 2 === 0 ? 1 : -1);
  for (const side of [-1, 1]) {
    const pushed = touched.filter(({ number }) => sideOf(number) === side);
    const by = Math.max(0, ...pushed.map((one) => one.by));
    for (const { number } of pushed) number.shoves.push({ at: tick, by: side * by });
  }
}

/** A qué distancia de su lugar aparece, para no tapar a otro que todavía está quieto. */
function freeOffset(number: DamageNumber, others: readonly DamageNumber[], tick: number): number {
  const still = others.filter((other) => numberLook(other, tick)?.lift === 0);
  const { x, y } = number.at;
  const step = sizeOf(number).width + GAP;
  for (const steps of [0, 1, -1, 2, -2, 3, -3]) {
    const moved = { ...number, at: { x: x + steps * step, y } };
    if (still.every((other) => overlap(moved, other, tick) <= 0)) return steps * step;
  }
  return 0;
}

/** Dónde está su medio en ese paso, contando los empujones y lo que subió. */
export function placeOf(number: DamageNumber, tick: number): Vector {
  const { at, shoves } = number;
  const shoved = shoves.reduce((sum, shove) => {
    // Sale rápido y frena, como cualquier empujón.
    const left = 1 - Math.min(1, (tick - shove.at) / SHOVE_TICKS);
    return sum + shove.by * (1 - left * left);
  }, 0);
  return { x: at.x + shoved, y: at.y - (numberLook(number, tick)?.lift ?? 0) };
}

/** Cuánto subió, cuánto se ve y de qué tamaño. `null` si ya se fue. */
export function numberLook(
  number: Pick<DamageNumber, 'critical' | 'barrel' | 'changedAt'>,
  tick: number,
): { lift: number; alpha: number; scale: number } | null {
  const waited = tick - number.changedAt - HOLD[styleOf(number)];
  const progress = Math.max(0, waited / LEAVE.ticks);
  if (progress >= 1) return null;
  return {
    lift: LEAVE.height * progress * progress,
    alpha: 1 - progress,
    // Nada entre el doble y el normal: las letras se verían rotas.
    scale: number.critical && progress === 0 ? 2 : 1,
  };
}
