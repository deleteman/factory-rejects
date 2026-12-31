import { expect, it } from 'vitest';
import { wideContent, playFight } from './test-fight';

// En tandas, para que una máquina ocupada no se pase del tiempo.
const BATCHES = [3, 4];
const FIGHTS_PER_BATCH = 12;
const TIMEOUT_MS = 120_000;
const FIGHT = { content: wideContent, comesAndGoes: true };

const seen = new Map<string, number>();
const count = (type: string) => seen.set(type, (seen.get(type) ?? 0) + 1);

it.each(BATCHES)(
  `tanda %i: ${FIGHTS_PER_BATCH} peleas al azar con gente que entra y sale no rompen nada`,
  (batch) => {
    for (let fight = 0; fight < FIGHTS_PER_BATCH; fight++) {
      playFight(batch * 1000 + fight, { ...FIGHT, count });
    }
  },
  TIMEOUT_MS,
);

it(
  'con la misma semilla, una pelea sale siempre igual',
  () => {
    for (const seed of [1, 2, 3]) expect(playFight(seed, FIGHT)).toBe(playFight(seed, FIGHT));
  },
  TIMEOUT_MS,
);

it('entre todas pasa de todo: si no, no lo estarían probando', () => {
  const wanted = [
    ...['playerJoined', 'playerLeft', 'playerArrived', 'playerDown', 'playerReturned'],
    ...['shieldHit', 'critical', 'enemyKilled', 'weaponExploded', 'streakRaised'],
  ];
  for (const type of wanted) expect(seen.get(type) ?? 0, type).toBeGreaterThan(20);
});
