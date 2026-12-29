import type { Build } from '../../chain/chain';
import {
  CHASSIS_NAMES,
  type ChassisName,
  type GameContent,
  type LoadoutContent,
} from '../../content/schemas';
import { TICKS_PER_SECOND } from '../../simulation-constants';
import type { WeaponSwap } from '../commands';
import type { PlayerState, WeaponState } from '../simulation-state';

type Armed = Pick<PlayerState, 'slots' | 'weapons' | 'active'>;

/** Un arma recién agarrada: lista para disparar, sin ninguna pieza marcada. */
export function readyWeapon(pieces: readonly string[], shots: number): WeaponState {
  return { pieces: [...pieces], shots, cooldown: 0, marked: null };
}

/** Con qué empieza un jugador. En la mano lleva la primera que tenga. */
export function createWeapons(
  { slots, weapons }: LoadoutContent,
  content: Pick<GameContent, 'chassis'>,
): Armed {
  const load = (chassis: ChassisName) => {
    const pieces = weapons[chassis];
    return pieces && readyWeapon(pieces, content.chassis[chassis].shots);
  };
  return {
    slots: [...slots],
    weapons: { pistol: load('pistol'), smg: load('smg'), cannon: load('cannon') },
    active: CHASSIS_NAMES.find((chassis) => weapons[chassis]) ?? 'pistol',
  };
}

export function activeWeapon({ weapons, active }: Armed): WeaponState | null {
  return weapons[active];
}

/** Las piezas que se ejecutan al disparar: los slots fijos valen para las tres armas. */
export function buildOf(player: Armed): Build {
  return { slots: player.slots, weapon: activeWeapon(player)?.pieces ?? [] };
}

/** Cuántos pasos pasan entre un tiro y el siguiente. */
export function cooldownTicks(chassis: ChassisName, content: Pick<GameContent, 'chassis'>): number {
  return Math.round(TICKS_PER_SECOND / content.chassis[chassis].shotsPerSecond);
}

/** Cambia en el acto, sin espera. A un chasis que no tiene no cambia, y al recorrerlos lo saltea. */
export function swapWeapon(player: Armed, swap: WeaponSwap): void {
  if (swap !== 'next' && swap !== 'previous') {
    if (player.weapons[swap]) player.active = swap;
    return;
  }
  const owned = CHASSIS_NAMES.filter(
    (chassis) => chassis === player.active || player.weapons[chassis],
  );
  const index = owned.indexOf(player.active) + (swap === 'next' ? 1 : -1);
  player.active = owned.at(index % owned.length) ?? player.active;
}

/** Se queda sin la que tiene en la mano, y pasa a la próxima cargada. Si no hay, a la próxima. */
export function dropActive(player: Armed): void {
  const from = CHASSIS_NAMES.indexOf(player.active);
  player.weapons[player.active] = null;
  const following = [...CHASSIS_NAMES.slice(from + 1), ...CHASSIS_NAMES.slice(0, from)].filter(
    (chassis) => player.weapons[chassis],
  );
  const loaded = following.find((chassis) => (player.weapons[chassis]?.shots ?? 0) > 0);
  player.active = loaded ?? following[0] ?? player.active;
}

/** Cada arma lleva su propio tiempo entre tiros, también guardada. */
export function coolWeapons({ weapons }: Armed): void {
  for (const chassis of CHASSIS_NAMES) {
    const weapon = weapons[chassis];
    if (weapon && weapon.cooldown > 0) weapon.cooldown--;
  }
}
