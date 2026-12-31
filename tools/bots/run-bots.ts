import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { readContent } from '../content/read-content';
import { changeContent } from './change-content';
import { playRun, type RunReport } from './play-run';
import { checkGoals, checkGroupGoals, describeSummary, summarize } from './summary';

interface Job {
  seeds: number[];
  players: number;
  minutes: number;
  changes: string[];
}

/** Las metas están pensadas para esos minutos. Con más jugadores es otra. */
const GOAL = { players: 1, minutes: 5 };

function readNumber(name: string, text: string, max = Infinity): number {
  const value = Number(text);
  if (value > 0 && value <= max) return value;
  throw new Error(`--${name} no puede ser “${text}”`);
}

function readOptions() {
  const { values } = parseArgs({
    options: {
      runs: { type: 'string', default: '200' },
      players: { type: 'string', default: String(GOAL.players) },
      minutes: { type: 'string', default: String(GOAL.minutes) },
      seed: { type: 'string', default: '1' },
      set: { type: 'string', multiple: true, default: [] },
    },
  });
  return {
    runs: Math.ceil(readNumber('runs', values.runs)),
    players: Math.ceil(readNumber('players', values.players, 4)),
    minutes: readNumber('minutes', values.minutes),
    seed: Math.ceil(readNumber('seed', values.seed)),
    changes: values.set,
  };
}

function load(changes: readonly string[]) {
  return changes.reduce(changeContent, readContent(join(import.meta.dirname, '../../content')));
}

function playJob({ seeds, players, minutes, changes }: Job): RunReport[] {
  const content = load(changes);
  return seeds.map((seed) => playRun({ seed, players, minutes }, content));
}

function startWorker(job: Job): Promise<RunReport[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: job });
    worker.once('message', resolve);
    worker.once('error', reject);
  });
}

async function main(): Promise<void> {
  const { runs, players, minutes, seed, changes } = readOptions();
  // Antes de repartir: un dato inválido se avisa una sola vez.
  load(changes);
  // La mitad de los procesadores: la máquina se puede seguir usando.
  const workers = Math.min(runs, Math.ceil(availableParallelism() / 2));
  const seeds = Array.from({ length: runs }, (_, index) => seed + index);
  const jobs = Array.from({ length: workers }, (_, own) => ({
    seeds: seeds.filter((_seed, index) => index % workers === own),
    ...{ players, minutes, changes },
  }));
  const reports = (await Promise.all(jobs.map(startWorker))).flat();
  // Las sumas con decimales dependen del orden: así no importa cuántos procesos jugaron.
  const summary = summarize(reports.toSorted((a, b) => a.seed - b.seed));
  console.log(describeSummary(summary));
  if (minutes !== GOAL.minutes) return;
  const goals = players === GOAL.players ? checkGoals(summary) : checkGroupGoals(summary);
  console.log('\nMeta:');
  for (const { name, met } of goals) console.log(`  ${met ? 'sí' : 'NO'}  ${name}`);
}

if (isMainThread) await main();
else parentPort?.postMessage(playJob(workerData as Job));
