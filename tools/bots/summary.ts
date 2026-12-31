import { TICKS_PER_SECOND } from '../../src/core/simulation-constants';
import type { RunReport } from './play-run';

const TICKS_PER_MINUTE = 60 * TICKS_PER_SECOND;

/** Las partidas juntas. Lo que va por minuto es de cada jugador. */
export interface Summary {
  runs: number;
  /** De 0 a 1. */
  fell: number;
  /** Cuántas terminaron en cada minuto porque cayeron todos. */
  fellByMinute: number[];
  /** Cuántas veces cae cada jugador en la partida. De a varios puede pasar de 1, porque se vuelve. */
  downs: number;
  medianWave: number;
  cutsPerMinute: number;
  killsPerMinute: number;
  weaponsPerMinute: number;
  healedPerMinute: number;
  /** Qué parte del tiempo pasan en cada nivel, de 0 a 1. */
  levels: RunReport['levels'];
}

export interface GoalResult {
  name: string;
  met: boolean;
}

function median(values: readonly number[]): number {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = sorted.length / 2;
  const low = sorted[Math.ceil(middle) - 1] ?? 0;
  const high = sorted[Math.floor(middle)] ?? 0;
  return (low + high) / 2;
}

function countByMinute(reports: readonly RunReport[]): number[] {
  const minuteOf = ({ ticks }: RunReport) => Math.ceil(ticks / TICKS_PER_MINUTE);
  const fallen = reports.filter(({ fell }) => fell).map(minuteOf);
  return Array.from(
    { length: Math.max(...reports.map(minuteOf)) },
    (_, index) => fallen.filter((minute) => minute === index + 1).length,
  );
}

export function summarize(reports: readonly RunReport[]): Summary {
  const total = (valueOf: (report: RunReport) => number) =>
    reports.reduce((sum, report) => sum + valueOf(report), 0);
  const played = total(({ ticks, players }) => ticks * players);
  const perMinute = (valueOf: (report: RunReport) => number) =>
    (total(valueOf) / played) * TICKS_PER_MINUTE;
  return {
    runs: reports.length,
    fell: total(({ fell }) => Number(fell)) / reports.length,
    fellByMinute: countByMinute(reports),
    downs: total(({ downs }) => downs) / total(({ players }) => players),
    medianWave: median(reports.map(({ wave }) => wave)),
    cutsPerMinute: perMinute(({ cuts }) => cuts),
    killsPerMinute: perMinute(({ kills }) => kills),
    weaponsPerMinute: perMinute(({ weapons }) => weapons),
    healedPerMinute: perMinute(({ healed }) => healed),
    levels: {
      none: total(({ levels }) => levels.none) / played,
      x1: total(({ levels }) => levels.x1) / played,
      x2: total(({ levels }) => levels.x2) / played,
      x3: total(({ levels }) => levels.x3) / played,
    },
  };
}

const cutsStreak = ({ cutsPerMinute }: Summary): GoalResult => ({
  name: 'corta la Streak al menos una vez por minuto',
  met: cutsPerMinute >= 1,
});

/** La meta de la fase 4, pensada para un jugador y 5 minutos. */
export function checkGoals(summary: Summary): GoalResult[] {
  const { fell, levels } = summary;
  return [
    { name: 'cae antes del final entre el 30 y el 70%', met: fell >= 0.3 && fell <= 0.7 },
    cutsStreak(summary),
    { name: 'pasa menos del 40% del tiempo en x3', met: levels.x3 < 0.4 },
  ];
}

/**
 * La meta de a varios, en 5 minutos: cada uno cae tanto como jugando solo. Que caigan todos juntos no
 * sirve de medida, porque el que cae vuelve.
 */
export function checkGroupGoals(summary: Summary): GoalResult[] {
  const { downs } = summary;
  return [
    { name: 'cada uno cae entre 0,3 y 0,7 veces', met: downs >= 0.3 && downs <= 0.7 },
    cutsStreak(summary),
  ];
}

const percent = (part: number) => `${(part * 100).toFixed(0)}%`;

export function describeSummary(summary: Summary): string {
  const { levels } = summary;
  return [
    `Partidas: ${summary.runs}`,
    `Terminan antes, porque caen todos: ${percent(summary.fell)}`,
    `  en cada minuto: ${summary.fellByMinute.join(', ')}`,
    `Caídas por jugador: ${summary.downs.toFixed(2)}`,
    `Oleada a la que llega la del medio: ${summary.medianWave}`,
    `Streak: ${percent(levels.none)} sin nada, ${percent(levels.x1)} en x1, ${percent(levels.x2)} en x2, ${percent(levels.x3)} en x3`,
    'Por minuto y por jugador:',
    `  cortes de la Streak ${summary.cutsPerMinute.toFixed(1)}, bajas ${summary.killsPerMinute.toFixed(0)}`,
    `  armas que caen ${summary.weaponsPerMinute.toFixed(1)}, vida que recupera ${summary.healedPerMinute.toFixed(0)}`,
  ].join('\n');
}
