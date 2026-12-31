import { checkReplay } from './check-replay';

checkReplay({
  file: 'chrome-entrar-y-salir.json',
  has: 'gente que se suma, se va, vuelve, cae y regresa, y un trabado que cae junto al grupo',
  wanted: [
    ...['playerJoined', 'playerArrived', 'playerLeft'],
    ...['playerDown', 'playerReturned', 'playerRescued'],
  ],
});
