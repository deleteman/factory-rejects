import { checkReplay, everyOne } from './check-replay';

const ENEMIES = ['rat', 'gunner', 'brick'];

// Las más largas van cada una en su archivo: Vitest reparte archivos entre los procesadores.
checkReplay({
  file: 'chrome-tres-enemigos.json',
  has: 'críticos y bajas de los tres enemigos, escudos, los dos charcos, vida y toda la Streak',
  wanted: [
    ...['critical', 'enemyKilled'].flatMap((type) => everyOne(type, ENEMIES)),
    ...['puddleLeft', 'playerScalded'].flatMap((type) => everyOne(type, ['acid', 'lava'])),
    ...everyOne('streakRaised', ['x1', 'x2', 'x3']),
    ...['enemyFired', 'shieldHit', 'healthPicked', 'streakCut', 'coverBroken', 'explosion'],
  ],
});
