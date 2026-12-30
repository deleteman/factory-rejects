import type { GameContent } from '../content/schemas';
import type { PlayerId, SimulationCommand } from './commands';
import { advanceFuses } from './barrels';
import { advanceComebacks, arrive, startComebacks, steerMark } from './comeback';
import { standingRoom } from './covers';
import type { SimulationEvent } from './events';
import { createPlayer, isDown, touchPlayers, restartWhenAllDown } from './health';
import {
  advanceKnockback,
  advanceMotion,
  facePlayer,
  movePlayer,
  startJump,
} from './player-movement';
import { advanceHealthDrops, dropHealth, pickUpHealth } from './drops/health-drops';
import { advanceCorrosion } from './enemies/corrosion';
import { crushEnemies } from './enemies/enemy-damage';
import { advanceStreaks } from '../streak/streak';
import { advanceEnemyBullets } from './enemies/enemy-bullets';
import { advanceEnemies } from './enemies/enemy-movement';
import { advanceBelts } from './hazards/belts';
import { advancePresses } from './hazards/presses';
import { smashCovers } from './enemies/smash-covers';
import { advanceWaves } from './enemies/waves';
import { advancePuddles } from './puddles/advance-puddles';
import { speedLeft } from './puddles/under-feet';
import { advanceBullets, shoot } from './shooting';
import {
  advanceFloorWeapons,
  dropBasicPistols,
  pickUpWeapons,
  replaceWeapon,
} from './weapons/floor-weapons';
import { dropWeapons } from './weapons/drop-weapons';
import { advanceKeptPieces, markNext } from './weapons/keep-piece';
import { advanceThrown, isSpent, throwActive } from './weapons/throw';
import { coolWeapons, swapWeapon } from './weapons/weapons';
import type { PlayerState, SimulationState } from './simulation-state';

/** Lo que hace un jugador en este paso. Caído solo mueve la marca de dónde va a volver. */
function control(
  state: SimulationState,
  command: Extract<SimulationCommand, { type: 'control' }>,
  { content, current }: { content: GameContent; current: GameContent },
): SimulationEvent[] {
  const player = state.players.find(({ id }) => id === command.playerId);
  if (!player) return [];
  if (isDown(player)) {
    steerMark(player, command.move, content);
    return [];
  }
  if (command.jump) startJump(player);
  movePlayer(player, command.move, { content: current, speed: speedLeft(state, player, content) });
  facePlayer(player, command.move, command.aim);
  if (command.swap) swapWeapon(player, command.swap);
  if (command.mark) markNext(player);
  const events = command.replace ? replaceWeapon(state, player, current) : [];
  // Seguir apretando disparar con el cargador vacío también la tira.
  if (command.throw || (command.shoot && isSpent(player))) {
    events.push(...throwActive(state, player, current));
  }
  if (command.shoot) events.push(...shoot(state, player, content));
  return events;
}

/** `before` son los que ya jugaban: si hay alguno, la pelea está empezada. */
function join(
  state: SimulationState,
  playerId: PlayerId,
  { before, content }: { before: readonly PlayerState[]; content: GameContent },
): SimulationEvent[] {
  if (state.players.some(({ id }) => id === playerId)) return [];
  const player = createPlayer(playerId, content);
  if (before.length > 0) arrive(player, before, { state, content });
  state.players.push(player);
  return [{ type: 'playerJoined', playerId }];
}

/** Lo que le pasa a un jugador solo, sin que toque nada. */
function advancePlayer(
  state: SimulationState,
  player: PlayerState,
  current: GameContent,
): SimulationEvent[] {
  const { height } = player;
  advanceKnockback(player, current);
  advanceMotion(player, current);
  coolWeapons(player);
  if (player.safeTicks > 0) player.safeTicks--;
  if (player.guardTicks > 0) player.guardTicks--;
  return player.height < height && !isDown(player) ? crushEnemies(state, player, current) : [];
}

/** Avanza la partida un paso: modifica `state` y devuelve lo que pasó. */
export function stepSimulation(
  state: SimulationState,
  commands: readonly SimulationCommand[],
  content: GameContent,
): SimulationEvent[] {
  // Antes que los controles: un clavo nuevo se ve primero en la punta del arma.
  const events = [
    ...advanceFuses(state, content),
    ...advanceCorrosion(state, content),
    ...advanceBullets(state, content),
  ];
  // Antes que las tiradas: una pieza recién salida espera al próximo paso.
  events.push(...advanceKeptPieces(state, content));
  events.push(...advanceThrown(state, { ...content, room: standingRoom(state, content.room) }));
  const current = { ...content, room: standingRoom(state, content.room) };
  const before = [...state.players];
  for (const command of commands) {
    events.push(
      ...(command.type === 'join'
        ? join(state, command.playerId, { before, content: current })
        : control(state, command, { content, current })),
    );
  }
  for (const player of state.players) events.push(...advancePlayer(state, player, current));
  advanceFloorWeapons(state, current);
  dropBasicPistols(state, current);
  events.push(...pickUpWeapons(state, content));
  advanceHealthDrops(state, current);
  events.push(...pickUpHealth(state, content));
  events.push(...advanceEnemies(state, current));
  advanceBelts(state, current);
  events.push(...smashCovers(state, content));
  events.push(...advanceEnemyBullets(state, content));
  events.push(...advancePuddles(state, content));
  events.push(...advancePresses(state, content));
  events.push(...advanceComebacks(state, current));
  // Después de aplastar: a quien les cae encima no lo lastiman.
  events.push(...touchPlayers(state, current));
  startComebacks(state, content);
  events.push(...advanceStreaks(state, events, content));
  // Con la Streak al día: de ella depende lo que cae.
  dropWeapons(state, events, content);
  dropHealth(state, events, content);
  events.push(...advanceWaves(state, current));
  events.push(...restartWhenAllDown(state, content));
  state.tick++;
  return events;
}
