import { checkReplay } from './check-replay';

checkReplay({
  file: 'chrome-cinta-y-prensa.json',
  has: 'una prensa que les pega a enemigos y a jugadores, y la sala que vuelve a empezar',
  wanted: ['press damageDealt', 'press playerHit', 'press nobody', 'roomRestarted'],
});
