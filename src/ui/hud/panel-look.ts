import { CHASSIS_NAMES, type ChassisName } from '../../core/content/schemas';
import type { PlayerState } from '../../core/simulation/simulation-state';
import { slotToFill } from '../../core/simulation/weapons/keep-piece';
import { activeWeapon } from '../../core/simulation/weapons/weapons';
import type { SlotLook } from '../components/slot';

const BLINK_TICKS = 9;
const FRESH_TICKS = 40;

/** La última pieza que comió: en qué slot fijo quedó, y en qué paso. */
export interface Eaten {
  slot: number;
  tick: number;
}

interface Limits {
  players: { health: number };
  chassis: Record<ChassisName, { shots: number }>;
}

export interface PanelLook {
  /** De 0 a 1. */
  health: number;
  /** En el orden en que se ejecutan: primero los fijos y después los del arma. */
  fixed: SlotLook[];
  /** `null` si no tiene ninguna. */
  weapon: { chassis: ChassisName; slots: SlotLook[]; shots: number; load: number } | null;
  /** Las otras dos. Sin piezas es una que no tiene. */
  others: { chassis: ChassisName; pieces: readonly string[] | null }[];
}

const fraction = (value: number, total: number) => Math.min(1, Math.max(0, value / total));

/** Lo que muestra el panel de un jugador en ese paso. */
export function panelLook(
  player: Pick<PlayerState, 'health' | 'slots' | 'nextSlot' | 'weapons' | 'active'>,
  limits: Limits,
  { tick, eaten = null }: { tick: number; eaten?: Eaten | null },
): PanelLook {
  const { health, slots, active, weapons } = player;
  const weapon = activeWeapon(player);
  const next = slotToFill(player);
  const blinkOff = weapon?.marked != null && Math.floor(tick / BLINK_TICKS) % 2 === 1;
  const fresh = eaten && tick - eaten.tick < FRESH_TICKS ? eaten.slot : null;
  const frameOf = (piece: string | null, index: number): SlotLook['frame'] => {
    if (index === fresh) return 'marcada';
    if (index === next) return 'proximo';
    return piece === null ? 'vacio' : 'pieza';
  };
  return {
    health: fraction(health, limits.players.health),
    fixed: slots.map((piece, index) => ({
      piece,
      frame: frameOf(piece, index),
      dimmed: index === next && piece !== null && blinkOff,
    })),
    weapon: weapon && {
      chassis: active,
      slots: weapon.pieces.map((piece, index) => ({
        piece,
        frame: index === weapon.marked ? 'marcada' : 'pieza',
        dimmed: false,
      })),
      shots: weapon.shots,
      load: fraction(weapon.shots, limits.chassis[active].shots),
    },
    others: CHASSIS_NAMES.filter((chassis) => chassis !== active).map((chassis) => ({
      chassis,
      pieces: weapons[chassis]?.pieces ?? null,
    })),
  };
}
