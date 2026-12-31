import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CHASSIS_NAMES } from '../../src/core/content/schemas';
import { checkReplay, everyOne, REPLAYS } from './check-replay';

checkReplay({
  file: 'chrome-tirar-y-comer.json',
  has: 'las tres armas, que se tiran y se agarran del piso, y piezas que se comen',
  wanted: [
    ...['weaponFired', 'weaponThrown', 'weaponExploded', 'weaponPicked'].flatMap((type) =>
      everyOne(type, CHASSIS_NAMES),
    ),
    ...['pieceEaten', 'playerDown'],
  ],
});

const REST = [
  'chrome-cadenas.json',
  'chrome-dos-jugadores.json',
  'chrome-numero-cambiado.json',
  'dos-jugadores.json',
];
for (const file of REST) checkReplay({ file, has: 'una partida entera', wanted: ['weaponFired'] });

it('ninguna partida grabada queda sin repetir', () => {
  const tests = readdirSync(import.meta.dirname).filter((file) => file.endsWith('.test.ts'));
  const code = tests.map((file) => readFileSync(`${import.meta.dirname}/${file}`, 'utf8')).join();
  expect(REPLAYS.filter((file) => !code.includes(`'${file}'`))).toEqual([]);
});
