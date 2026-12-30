import { resolvePosition } from '../collision/collision';
import { roomObstacles, supportHeight } from '../collision/room-solids';
import type { GameContent } from '../content/schemas';
import { frameGroup, SCREEN } from '../framing/frame-group';
import { clamp, limitLength, type Vector } from '../math/vector';
import { distanceBetween } from '../navigation/chase-field';
import { secondsToTicks, TICKS_PER_SECOND } from '../simulation-constants';
import { damageEnemy } from './enemies/enemy-damage';
import { contentOf } from './enemies/enemy-kind';
import type { SimulationEvent } from './events';
import { isDown, standing } from './health';
import { pushAway } from './push';
import type { PlayerState, SimulationState } from './simulation-state';

/** Más alto que todo a lo que se puede subir: desde ahí solo estorba lo que no se puede pisar. */
const SKY = 1e6;
/** Lo que queda entre la marca y el borde de la pantalla, para que el cuerpo entre entero. */
const MARGIN = { side: 16, top: 40, bottom: 12 };

/** Cuántos pasos espera el que cayó esa cantidad de veces en la sala. */
export function comebackTicks(falls: number, { players }: Pick<GameContent, 'players'>): number {
  const { delay, perFall, most } = players.comeback;
  return secondsToTicks(Math.min(most, delay + perFall * (falls - 1)));
}

/** De 0 a 1, cuánto lleva cayendo del cielo. `null` si todavía espera, o si está en pie. */
export function dropProgress(
  { comeback }: Pick<PlayerState, 'comeback'>,
  { players }: Pick<GameContent, 'players'>,
): number | null {
  const total = secondsToTicks(players.comeback.dropDuration);
  return comeback && comeback.left <= total ? 1 - comeback.left / total : null;
}

/** La marca pasa por encima de todo, menos de donde no se puede caer. */
function moveMark(mark: Vector, target: Vector, { players, room }: GameContent): Vector {
  return resolvePosition(mark, target, players.bodyRadius, roomObstacles(room, SKY));
}

/** A qué altura pisa quien cae ahí: en el piso, o arriba de una plataforma o de una caja. */
export function landingHeight(
  mark: Vector,
  { players, room }: Pick<GameContent, 'players' | 'room'>,
): number {
  return supportHeight(room, mark, { radius: players.bodyRadius, height: SKY });
}

/** Mientras espera, elige dónde va a volver. Cuando ya está cayendo, no. */
export function steerMark(player: PlayerState, move: Vector, content: GameContent): void {
  const { comeback } = player;
  if (!comeback || dropProgress(player, content) !== null) return;
  const { x, y } = limitLength(move, 1);
  const distance = content.players.comeback.markSpeed / TICKS_PER_SECOND;
  const target = { x: comeback.mark.x + x * distance, y: comeback.mark.y + y * distance };
  comeback.mark = moveMark(comeback.mark, target, content);
}

/** Los que siguen peleando mueven la cámara: la marca va con ella. */
function keepInView(mark: Vector, fighting: readonly PlayerState[], content: GameContent): Vector {
  const positions = fighting.map(({ position }) => position);
  const corner = frameGroup(positions, { screen: SCREEN, room: content.room });
  const target = {
    x: clamp(mark.x, corner.x + MARGIN.side, corner.x + SCREEN.width - MARGIN.side),
    y: clamp(mark.y, corner.y + MARGIN.top, corner.y + SCREEN.height - MARGIN.bottom),
  };
  return moveMark(mark, target, content);
}

/** Dónde cae el que se suma, alrededor de alguien del grupo. */
const BESIDE: readonly Vector[] = [
  ...[
    { x: 48, y: 0 },
    { x: -48, y: 0 },
    { x: 0, y: 48 },
    { x: 0, y: -48 },
  ],
  ...[
    { x: 34, y: 34 },
    { x: -34, y: 34 },
    { x: 34, y: -34 },
    { x: -34, y: -34 },
  ],
];

/** Al lado de alguien del grupo, a la vista, sin caerle encima a nadie y lo más lejos posible de los enemigos. */
function placeBeside(
  fighting: readonly PlayerState[],
  { players, enemies }: SimulationState,
  content: GameContent,
): Vector {
  const nearest = (from: Vector, others: readonly Vector[]) =>
    Math.min(...others.map((other) => distanceBetween(from, other)));
  const taken = players.flatMap(({ position, comeback }) => [comeback?.mark ?? position]);
  const hostile = enemies.alive.map(({ position }) => position);
  const places = fighting.flatMap(({ position }) =>
    BESIDE.map(({ x, y }) => {
      const beside = moveMark(position, { x: position.x + x, y: position.y + y }, content);
      return keepInView(beside, fighting, content);
    }),
  );
  const free = places.filter((place) => nearest(place, taken) >= 2 * content.players.bodyRadius);
  // Si no hay lugar, encima de alguien también vale: los jugadores no se chocan entre ellos.
  const [first = { x: 0, y: 0 }, ...others] = free.length > 0 ? free : places;
  return others.reduce(
    (best, place) => (nearest(place, hostile) > nearest(best, hostile) ? place : best),
    first,
  );
}

/**
 * El que se suma con la pelea empezada no aparece de golpe: cae del cielo junto al grupo. Hasta
 * entonces no cuenta como en pie. Si justo cayeron todos, entra cuando la sala vuelve a empezar.
 */
export function arrive(
  player: PlayerState,
  fighting: readonly PlayerState[],
  { state, content }: { state: SimulationState; content: GameContent },
): void {
  const up = standing(fighting);
  const mark = up.length > 0 ? placeBeside(up, state, content) : { ...player.position };
  const left = secondsToTicks(content.players.comeback.arrival);
  // Si se había ido antes de llegar, su vida es la que traía.
  const arriving = player.comeback?.arriving ?? player.health;
  Object.assign(player, {
    ...{ health: 0, position: { ...mark }, comeback: { left, mark, arriving } },
  } satisfies Partial<PlayerState>);
}

/** Los que cayeron en este paso empiezan a esperar. */
export function startComebacks({ players }: SimulationState, content: GameContent): void {
  for (const player of players) {
    if (!isDown(player) || player.comeback) continue;
    player.falls++;
    const left = comebackTicks(player.falls, content);
    player.comeback = { left, mark: { ...player.position }, arriving: null };
  }
}

/** Con alguien en pie, los caídos se acercan un paso a volver. Si cayeron todos, ya no vuelve nadie. */
export function advanceComebacks(state: SimulationState, content: GameContent): SimulationEvent[] {
  // Los que ya estaban en pie: el que vuelve recién mueve la cámara en el próximo paso.
  const fighting = standing(state.players);
  if (fighting.length === 0) return [];
  const { health, comeback: rules } = content.players;
  const { healthShare, impact } = rules;
  return state.players.flatMap((player) => {
    const { comeback } = player;
    if (!comeback) return [];
    comeback.left--;
    comeback.mark = keepInView(comeback.mark, fighting, content);
    if (comeback.left > 0) return [];
    const { mark, arriving } = comeback;
    const height = land(player, { mark, health: arriving ?? health * healthShare }, content);
    const landed = { playerId: player.id, position: { ...mark }, height };
    if (arriving !== null) return [{ type: 'playerArrived', ...landed }];
    const { radius } = impact;
    return [{ type: 'playerReturned', ...landed, radius }, ...strike(state, player, content)];
  });
}

/** Queda en pie en su marca, con sus armas y sus piezas. Devuelve a qué altura. */
function land(
  player: PlayerState,
  { mark, health }: { mark: Vector; health: number },
  content: GameContent,
): number {
  const { players } = content;
  const { protection } = players.comeback;
  const height = landingHeight(mark, content);
  Object.assign(player, {
    ...{ position: { ...mark }, height, motion: { type: 'grounded' }, push: { x: 0, y: 0 } },
    ...{ health, comeback: null },
    ...{ safeTicks: secondsToTicks(protection), guardTicks: secondsToTicks(protection) },
  } satisfies Partial<PlayerState>);
  return height;
}

/** El golpe de volver, a los enemigos que tiene cerca. */
function strike(
  state: SimulationState,
  player: PlayerState,
  content: GameContent,
): SimulationEvent[] {
  const by = { playerId: player.id, critChance: 0, ignoresShields: true };
  const { damage, radius } = content.players.comeback.impact;
  // Donde se los ve, como en una explosión: lo que está en una plataforma se ve más arriba.
  const seen = (body: { position: Vector; height: number }) => ({
    x: body.position.x,
    y: body.position.y - body.height,
  });
  const center = seen(player);
  const reached = state.enemies.alive.filter(
    (enemy) => distanceBetween(center, seen(enemy)) < radius + contentOf(enemy, content).bodyRadius,
  );
  return reached.flatMap((enemy) => {
    const push = pushAway(center, seen(enemy), contentOf(enemy, content).blastPush);
    return damageEnemy(state, enemy, { damage, push, by, from: null, puddle: null }, content)
      .events;
  });
}
