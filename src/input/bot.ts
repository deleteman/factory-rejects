import type { GameContent } from '../core/content/schemas';
import { dot, limitLength, rotate, vectorLength, type Vector } from '../core/math/vector';
import { createRandom, nextRandom, type RandomState } from '../core/random/random';
import type { PlayerId, SimulationCommand } from '../core/simulation/commands';
import type { EnemyState, PlayerState, SimulationState } from '../core/simulation/simulation-state';

type Control = Extract<SimulationCommand, { type: 'control' }>;

/** Lo que recuerda entre un paso y otro. Tiene su propio azar: no gasta el de la partida. */
export interface Bot {
  playerId: PlayerId;
  random: RandomState;
  /** Hacia qué lado da vueltas alrededor de los enemigos. */
  side: -1 | 1;
  /** Cuántas veces le falta apretar para marcar la pieza que quiere. */
  marks: number;
  /** Lo último que decidió: lo sostiene hasta que vuelve a mirar. */
  held: Control;
}

/** Cada cuántos pasos mira y decide: una persona tarda unas dos décimas en reaccionar. */
const REACTION = 12;
/** Hasta cuántos grados le erra a la mira. */
const AIM_ERROR = 7;
const SHOOTING_RANGE = 300;
const COMFORT = 170;
const DANGER = 100;
const PUDDLE_DANGER = 45;
const BULLET_DANGER = 70;
const EDGE = 90;
/** Más cerca que esto, la marca iría y vendría entre una mirada y otra. */
const MARK_REACHED = 20;
const PICKUP_RANGE = 320;
const THROW_RANGE = 130;
/** Con esta parte del cargador ya conviene tirar el arma. */
const ALMOST_EMPTY = 0.25;
const TURN_BACK = 0.05;
const NOWHERE: Vector = { x: 0, y: 0 };

export function createBot(playerId: PlayerId, seed: number): Bot {
  return {
    playerId,
    random: createRandom(seed),
    side: 1,
    marks: 0,
    held: idle(playerId),
  };
}

function idle(playerId: PlayerId): Control {
  return {
    type: 'control',
    playerId,
    move: NOWHERE,
    aim: NOWHERE,
    jump: false,
    shoot: false,
    swap: null,
    throw: false,
    replace: false,
    mark: false,
  };
}

/** Lo que hace en este paso. Solo mira el estado, como una persona mira la pantalla. */
export function playStep(bot: Bot, state: SimulationState, content: GameContent): Control {
  const player = state.players.find(({ id }) => id === bot.playerId);
  if (!player) return idle(bot.playerId);
  // Tirar, reemplazar y marcar valen una sola vez: no se sostienen.
  const held = { ...bot.held, throw: false, replace: false, mark: false };
  // No todos miran en el mismo paso.
  const looks = (state.tick + bot.playerId * 3) % REACTION === 0;
  if (!looks) bot.held = held;
  else if (player.health > 0) bot.held = decide(bot, { player, state }, content);
  else bot.held = { ...idle(bot.playerId), move: steerComeback(player, state, content) };
  return bot.held;
}

/** Cae donde el golpe les pega a más enemigos. Si no hay ninguno, con un compañero en pie. */
function steerComeback(
  { id, comeback }: PlayerState,
  { enemies, players }: SimulationState,
  content: GameContent,
): Vector {
  // El que recién se suma cae donde lo ponen, y no pega.
  if (comeback?.arriving !== null) return NOWHERE;
  const from = { position: comeback.mark };
  const { radius } = content.players.comeback.impact;
  const hits = (enemy: EnemyState) =>
    enemies.alive.filter((other) => gapTo(enemy, other) < radius).length;
  const [crowded] = enemies.alive
    .map((enemy) => ({ enemy, hits: hits(enemy), gap: gapTo(from, enemy) }))
    .toSorted((a, b) => b.hits - a.hits || a.gap - b.gap);
  const friend = players.find((other) => other.id !== id && other.health > 0);
  const target = crowded?.enemy ?? friend;
  if (!target || gapTo(from, target) < MARK_REACHED) return NOWHERE;
  return pull(wayTo(from, target), 1);
}

interface Scene {
  player: PlayerState;
  state: SimulationState;
}

function decide(bot: Bot, { player, state }: Scene, content: GameContent): Control {
  if (nextRandom(bot.random) < TURN_BACK) bot.side = bot.side === 1 ? -1 : 1;
  const target = chooseTarget(player, state.enemies.alive);
  const threatened = isBulletComing(player, state);
  return {
    ...idle(bot.playerId),
    ...attack(bot, { player, state, target }, content),
    move: chooseMove(bot, { player, state, target }, content),
    jump: threatened,
    replace: wantsReplacement(player, state, content),
    mark: wantsMark(bot, player),
  };
}

function wayTo(from: { position: Vector }, to: { position: Vector }): Vector {
  return { x: to.position.x - from.position.x, y: to.position.y - from.position.y };
}

function gapTo(from: { position: Vector }, to: { position: Vector }): number {
  return vectorLength(wayTo(from, to));
}

function nearest<Item extends { position: Vector }>(
  player: PlayerState,
  items: readonly Item[],
): Item | undefined {
  return items.toSorted((a, b) => gapTo(player, a) - gapTo(player, b))[0];
}

/** El más cercano. Un Brick queda para el final si hay otro a tiro: sus balas no le hacen nada. */
function chooseTarget(player: PlayerState, enemies: readonly EnemyState[]): EnemyState | undefined {
  const soft = nearest(
    player,
    enemies.filter(({ kind }) => kind !== 'brick'),
  );
  return soft && gapTo(player, soft) < COMFORT * 1.5 ? soft : nearest(player, enemies);
}

function isBulletComing(player: PlayerState, { enemyBullets }: SimulationState): boolean {
  return enemyBullets.some((bullet) => {
    const way = wayTo(bullet, player);
    return vectorLength(way) < BULLET_DANGER && dot(way, bullet.velocity) > 0;
  });
}

interface Sight extends Scene {
  target: EnemyState | undefined;
}

function attack(
  bot: Bot,
  { player, state, target }: Sight,
  content: GameContent,
): Pick<Control, 'aim' | 'shoot' | 'throw'> {
  if (!target) return { aim: NOWHERE, shoot: false, throw: false };
  const way = wayTo(player, target);
  const distance = vectorLength(way) || 1;
  const error = (nextRandom(bot.random) * 2 - 1) * AIM_ERROR;
  const weapon = player.weapons[player.active];
  const almostEmpty =
    weapon !== null && weapon.shots <= content.chassis[player.active].shots * ALMOST_EMPTY;
  const crowd = state.enemies.alive.filter((enemy) => gapTo(player, enemy) < THROW_RANGE).length;
  return {
    aim: rotate({ x: way.x / distance, y: way.y / distance }, error),
    shoot: distance < SHOOTING_RANGE,
    throw: almostEmpty && (crowd >= 3 || (target.kind === 'brick' && distance < THROW_RANGE)),
  };
}

/** Suma lo que lo atrae y lo que lo aleja, cada cosa con su fuerza. */
function chooseMove(bot: Bot, { player, state, target }: Sight, content: GameContent): Vector {
  const pulls = [
    ...(target ? circle(bot, player, target) : []),
    ...state.enemies.alive.map((enemy) => flee(player, enemy, { from: DANGER, force: 1.6 })),
    ...state.puddles.active.map((puddle) =>
      flee(player, puddle, { from: PUDDLE_DANGER, force: 2 }),
    ),
    ...state.enemyBullets.map((bullet) => sidestep(player, bullet)),
    ...awayFromEdges(player, content),
    ...wantedDrops(player, state, content).map((drop) => pull(wayTo(player, drop), 1.1)),
  ];
  const total = pulls.reduce((sum, { x, y }) => ({ x: sum.x + x, y: sum.y + y }), NOWHERE);
  return limitLength(total, 1);
}

function pull(way: Vector, force: number): Vector {
  const length = vectorLength(way) || 1;
  return { x: (way.x / length) * force, y: (way.y / length) * force };
}

/** Se acerca hasta una distancia cómoda y da vueltas alrededor. */
function circle(bot: Bot, player: PlayerState, target: EnemyState): Vector[] {
  const way = wayTo(player, target);
  const around = pull({ x: -way.y * bot.side, y: way.x * bot.side }, 0.5);
  return vectorLength(way) > COMFORT ? [pull(way, 0.8), around] : [around];
}

/** Más fuerte cuanto más cerca. */
function flee(
  player: PlayerState,
  danger: { position: Vector },
  { from, force }: { from: number; force: number },
): Vector {
  const way = wayTo(danger, player);
  const distance = vectorLength(way);
  return distance < from ? pull(way, force * (1 - distance / from) + 0.2) : NOWHERE;
}

/** Se corre de costado, para el lado que ya le queda más lejos de la bala. */
function sidestep(player: PlayerState, bullet: { position: Vector; velocity: Vector }): Vector {
  const way = wayTo(bullet, player);
  if (vectorLength(way) > 2 * BULLET_DANGER || dot(way, bullet.velocity) <= 0) return NOWHERE;
  const aside = { x: -bullet.velocity.y, y: bullet.velocity.x };
  return pull(aside, dot(aside, way) >= 0 ? 1 : -1);
}

function awayFromEdges({ position }: PlayerState, { room }: GameContent): Vector[] {
  const force = 1.2;
  return [
    { x: position.x < EDGE ? force : 0, y: position.y < EDGE ? force : 0 },
    {
      x: position.x > room.width - EDGE ? -force : 0,
      y: position.y > room.height - EDGE ? -force : 0,
    },
  ];
}

/** Lo que va a buscar: la vida que le hace falta y un arma que no tiene. */
function wantedDrops(
  player: PlayerState,
  { healthDrops, floorWeapons }: SimulationState,
  content: GameContent,
): { position: Vector }[] {
  const hurt = player.health <= content.players.health - content.healthDrops.heal;
  const health = hurt ? nearest(player, healthDrops.lying) : undefined;
  const weapon = nearest(
    player,
    floorWeapons.lying.filter(({ chassis }) => !player.weapons[chassis]),
  );
  return [health, weapon].filter(
    (drop) => drop !== undefined && gapTo(player, drop) < PICKUP_RANGE,
  ) as { position: Vector }[];
}

/** Cambia la suya si la del piso trae más piezas, o si a la suya le queda poco. */
function wantsReplacement(
  player: PlayerState,
  { floorWeapons }: SimulationState,
  content: GameContent,
): boolean {
  const near = nearest(
    player,
    floorWeapons.lying.filter(({ chassis }) => player.weapons[chassis]),
  );
  if (!near || gapTo(player, near) > content.floorWeapons.pickup.distance) return false;
  const own = player.weapons[near.chassis];
  if (!own) return false;
  const almostEmpty = own.shots <= content.chassis[near.chassis].shots * ALMOST_EMPTY;
  return almostEmpty || near.pieces.length > own.pieces.length;
}

/** En cada arma nueva marca una pieza al azar, para comerla cuando la tire. */
function wantsMark(bot: Bot, player: PlayerState): boolean {
  const weapon = player.weapons[player.active];
  if (!weapon || weapon.pieces.length === 0) return false;
  if (weapon.marked === null) {
    bot.marks = 1 + Math.floor(nextRandom(bot.random) * weapon.pieces.length);
  }
  if (bot.marks === 0) return false;
  bot.marks--;
  return true;
}
