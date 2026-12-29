import type { Build } from '../chain/chain';
import type { Room } from '../content/room-schema';
import { testContent } from '../content/test-content';
import type { Vector } from '../math/vector';
import type { SimulationCommand } from './commands';
import type { SimulationEvent } from './events';
import { createWeapons } from './weapons/weapons';
import { createSimulation, type PlayerState, type EnemyState } from './simulation-state';
import { stepSimulation } from './step-simulation';

export const STILL = { x: 0, y: 0 };
export const RIGHT = { x: 1, y: 0 };

/** Los avisos de cada disparo, de cada golpe, de cuánto sacó y de la Streak van aparte: casi ninguna prueba los mira. */
export const withoutShooting = (events: readonly SimulationEvent[]) =>
  events.filter(
    ({ type }) =>
      !['bulletHit', 'weaponFired', 'damageDealt', 'streakRaised', 'streakCut'].includes(type),
  );

/** Le da una Pistol cargada con esas piezas. Puede llevar más de las que entran en el juego. */
export function arm(player: PlayerState, build: Partial<Build>): void {
  const { slots = [null, null, null], weapon = ['nail'] } = build;
  const weapons = { pistol: [...weapon], smg: null, cannon: null };
  Object.assign(player, createWeapons({ slots: [...slots], weapons }, testContent));
}

/** Un jugador en (100, 180) con esas piezas, en una sala de 640 × 360. */
export function shooter(build: Partial<Build>, room: Partial<Room> = {}) {
  const content = { ...testContent, room: { ...testContent.room, ...room } };
  const state = createSimulation(1);
  stepSimulation(state, [{ type: 'join', playerId: 0 }], content);
  const [player] = state.players;
  if (!player) throw new Error('El jugador no se sumó');
  player.position = { x: 100, y: 180 };
  arm(player, build);
  const events: SimulationEvent[] = [];
  const impacts: SimulationEvent[] = [];
  const step = (ticks = 1, controls: { aim?: Vector; shoot?: boolean } = {}) => {
    const command: SimulationCommand = {
      ...{
        type: 'control',
        playerId: 0,
        move: STILL,
        jump: false,
        swap: null,
        throw: false,
        replace: false,
        mark: false,
      },
      ...{ aim: STILL, shoot: false, ...controls },
    };
    for (let tick = 0; tick < ticks; tick++) {
      const happened = stepSimulation(state, [command], content);
      events.push(...withoutShooting(happened));
      impacts.push(...happened.filter(({ type }) => type === 'bulletHit'));
    }
  };
  const fire = (aim: Vector = RIGHT) => {
    step(1, { aim, shoot: true });
  };
  return { state, player, events, impacts, step, fire };
}

/** Una Rat parada a la altura del jugador de `shooter`. */
export const ratAt = (id: number, x: number, health = 20): EnemyState => ({
  ...{ id, kind: 'rat', position: { x, y: 180 }, height: 0, motion: { type: 'grounded' } },
  ...{ facing: RIGHT, health, push: STILL, corrosion: null, gun: null, hitBy: [] },
});
