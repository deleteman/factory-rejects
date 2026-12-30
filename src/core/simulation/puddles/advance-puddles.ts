import { supportHeight } from '../../collision/room-solids';
import type { GameContent, PuddleContent } from '../../content/schemas';
import { secondsToTicks } from '../../simulation-constants';
import { damageCover, isBroken, standingRoom } from '../covers';
import { damageEnemy } from '../enemies/enemy-damage';
import type { SimulationEvent } from '../events';
import { isDown, standing } from '../health';
import type { PuddleState, SimulationState } from '../simulation-state';
import { puddleContentOf, puddlesUnder, reachesArea } from './under-feet';

/** Lo sostiene lo que tiene debajo del medio: con un punto alcanza. */
const CENTER = 1;

/** Los charcos lastiman a quien los pisa, encienden barriles y se apagan. `content` trae la sala entera. */
export function advancePuddles(state: SimulationState, content: GameContent): SimulationEvent[] {
  const { puddles } = state;
  if (puddles.active.length === 0) return [];
  const room = standingRoom(state, content.room);
  for (const puddle of puddles.active) {
    puddle.ticks++;
    const { position, height } = puddle;
    // Si se rompió la caja que tenía debajo, cae.
    puddle.height = supportHeight(room, position, { radius: CENTER, height });
  }
  puddles.active = puddles.active.filter(
    (puddle) => puddle.ticks < secondsToTicks(puddleContentOf(puddle, content).duration),
  );
  // Todos muerden en el mismo paso: así, dos encimados no pegan más seguido que uno.
  if (state.tick % secondsToTicks(content.puddles.interval) !== 0) return [];
  return [
    ...lightBarrels(state, content),
    ...biteEnemies(state, content),
    ...bitePlayers(state, content),
  ];
}

function lightBarrels(state: SimulationState, content: GameContent): SimulationEvent[] {
  const burning = state.puddles.active.filter(
    (puddle) => puddle.height === 0 && puddleContentOf(puddle, content).lightsBarrels,
  );
  const events: SimulationEvent[] = [];
  for (const [cover, { footprint, explosive }] of content.room.covers.entries()) {
    if (!footprint || !explosive || isBroken(state, cover)) continue;
    if (state.covers.some(({ index, fuse }) => index === cover && fuse !== null)) continue;
    const touching = burning.find((puddle) => reachesArea(puddle, footprint, content));
    if (!touching) continue;
    events.push(
      damageCover(state, { cover, damage: content.covers.health, by: touching.by }, content),
    );
  }
  return events;
}

/** De los que pisa, el que más le saca, y cuánto en esta mordida. */
function strongest(
  puddles: readonly PuddleState[],
  who: keyof PuddleContent['damage'],
  content: GameContent,
): { puddle: PuddleState; damage: number } | null {
  let worst: { puddle: PuddleState; damage: number } | null = null;
  for (const puddle of puddles) {
    const damage = puddleContentOf(puddle, content).damage[who] * content.puddles.interval;
    if (!worst || damage > worst.damage) worst = { puddle, damage };
  }
  return worst;
}

function biteEnemies(state: SimulationState, content: GameContent): SimulationEvent[] {
  // Primero se ve quién pisa qué: el charco que deja uno que muere no muerde en el mismo paso.
  const bites = state.enemies.alive.map((enemy) => ({
    enemy,
    bite: strongest(puddlesUnder(state, enemy, content), 'enemies', content),
  }));
  return bites.flatMap(({ enemy, bite }) => {
    if (!bite) return [];
    const { kind, by: playerId } = bite.puddle;
    const by = playerId === null ? null : { playerId, critChance: 0, ignoresShields: true };
    const blow = { damage: bite.damage, push: null, by, from: null };
    const { events } = damageEnemy(
      state,
      enemy,
      { ...blow, puddle: { kind, by: playerId } },
      content,
    );
    // Muerde muchas veces por segundo: con el destello de cada golpe quedaría todo blanco.
    return events.filter(({ type }) => type !== 'enemyHit');
  });
}

/** A los jugadores no los empuja ni los protege: hay que salir. Al que recién volvió no le hace nada. */
function bitePlayers(state: SimulationState, content: GameContent): SimulationEvent[] {
  return standing(state.players).flatMap((player): SimulationEvent[] => {
    if (player.guardTicks > 0) return [];
    const bite = strongest(puddlesUnder(state, player, content), 'players', content);
    if (!bite) return [];
    player.health = Math.max(0, player.health - bite.damage);
    if (isDown(player)) return [{ type: 'playerDown', playerId: player.id }];
    return [{ type: 'playerScalded', playerId: player.id, kind: bite.puddle.kind }];
  });
}
