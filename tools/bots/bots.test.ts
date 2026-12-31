import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { testContent } from '../../src/core/content/test-content';
import { readContent } from '../content/read-content';
import { changeContent } from './change-content';
import { playRun, type RunReport } from './play-run';
import { checkGoals, checkGroupGoals, summarize } from './summary';

const content = readContent(join(import.meta.dirname, '../../content'));

const report = (changes: Partial<RunReport>): RunReport => ({
  ...{ seed: 1, players: 1, fell: false, ticks: 3600, wave: 4 },
  ...{ downs: 0, cuts: 0, kills: 0, weapons: 0, healed: 0 },
  levels: { none: 3600, x1: 0, x2: 0, x3: 0 },
  ...changes,
});

// Son partidas enteras: en una máquina lenta no entran en los 5 s de siempre.
describe('la partida de un bot', { timeout: 60_000 }, () => {
  // Una sola partida para las tres primeras: jugarla es lo que tarda.
  const options = { seed: 1, players: 1, minutes: 0.3 };
  let first: RunReport;
  beforeAll(() => {
    first = playRun(options, content);
  }, 60_000);

  it('sale igual con la misma semilla', () => {
    expect(playRun(options, content)).toEqual(first);
  });

  it('cambia con otra semilla', () => {
    expect(playRun({ ...options, seed: 2 }, content).levels).not.toEqual(first.levels);
  });

  it('mata enemigos y pasa de oleada', () => {
    expect(first.kills).toBeGreaterThan(5);
    expect(first.wave).toBeGreaterThan(1);
  });

  it('termina cuando caen todos', () => {
    const fragile = changeContent(content, 'players.health=1');
    const { fell, ticks } = playRun({ seed: 1, players: 2, minutes: 2 }, fragile);
    expect(fell).toBe(true);
    expect(ticks).toBeLessThan(2 * 3600);
  });

  it('cuenta el tiempo de Streak de cada jugador', () => {
    const { levels, ticks } = playRun({ seed: 1, players: 2, minutes: 0.2 }, content);
    expect(levels.none + levels.x1 + levels.x2 + levels.x3).toBe(2 * ticks);
  });
});

describe('el resumen', () => {
  it('cuenta por minuto y por jugador', () => {
    const summary = summarize([
      report({ cuts: 4, kills: 60, players: 2 }),
      report({ ticks: 7200, cuts: 4, fell: true, levels: { none: 0, x1: 0, x2: 3600, x3: 3600 } }),
    ]);
    expect(summary).toMatchObject({ runs: 2, fell: 0.5, medianWave: 4, cutsPerMinute: 2 });
    expect(summary.levels).toEqual({ none: 0.25, x1: 0, x2: 0.25, x3: 0.25 });
  });

  it('dice en qué minuto terminan las que no llegan al final', () => {
    const { fellByMinute } = summarize([
      report({ ticks: 3599, fell: true }),
      report({ ticks: 3600, fell: true }),
      report({ ticks: 3601, fell: true }),
      report({ ticks: 9000 }),
    ]);
    expect(fellByMinute).toEqual([2, 1, 0]);
  });

  it('cuenta cuántas veces cae cada jugador', () => {
    expect(summarize([report({ players: 4, downs: 1 })]).downs).toBe(0.25);
  });

  it('sabe si se cumple la meta', () => {
    const good = summarize([
      report({ cuts: 1, fell: true }),
      report({ cuts: 1, levels: { none: 2400, x1: 0, x2: 0, x3: 1200 } }),
    ]);
    expect(checkGoals(good).map(({ met }) => met)).toEqual([true, true, true]);
    const bad = summarize([report({ levels: { none: 0, x1: 0, x2: 0, x3: 3600 } })]);
    expect(checkGoals(bad).map(({ met }) => met)).toEqual([false, false, false]);
  });

  it.each([
    [1, false],
    [3, true],
    [5, true],
    [6, false],
  ])('de a varios, cada uno cae tanto como jugando solo: %d caídas entre 8', (downs, met) => {
    const x3 = { none: 0, x1: 0, x2: 0, x3: 4 * 3600 };
    const group = summarize([
      report({ players: 4, downs, cuts: 9, levels: x3 }),
      report({ players: 4, cuts: 9, levels: x3 }),
    ]);
    // Que caigan todos juntos y el tiempo en x3 no son parte de esta meta.
    expect(checkGroupGoals(group).map((goal) => goal.met)).toEqual([met, true]);
  });
});

describe('probar un número sin tocar los archivos', () => {
  it('cambia solo la copia', () => {
    const changed = changeContent(testContent, 'enemies.kinds.rat.runSpeed=90');
    expect(changed.enemies.kinds.rat?.runSpeed).toBe(90);
    expect(testContent.enemies.kinds.rat?.runSpeed).toBe(120);
  });

  it.each(['enemies.kinds.cat.runSpeed=90', 'players.health=mucha', 'players=3', 'players.health'])(
    'avisa si no se puede: %s',
    (change) => {
      expect(() => changeContent(testContent, change)).toThrow('No se puede cambiar');
    },
  );
});
