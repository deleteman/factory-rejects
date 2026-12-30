import type { Vector } from '../core/math/vector';
import type { WeaponSwap } from '../core/simulation/commands';

/** El teclado y el mouse son un solo dispositivo: los usa la misma persona. */
export type DeviceId = 'keyboard' | `gamepad-${number}`;

/** Lo que hace un dispositivo en este momento, ya sin botones con nombre. */
export interface DeviceReading {
  device: DeviceId;
  /** Si apretó cualquier botón: con eso alcanza para sumarse. */
  pressed: boolean;
  jump: boolean;
  shoot: boolean;
  /** Solo en la lectura en que lo apretó: mantenerlo no sigue cambiando. */
  swap: WeaponSwap | null;
  /** Tirar el arma, reemplazarla y marcar una pieza: también una vez por toque. */
  throw: boolean;
  replace: boolean;
  mark: boolean;
  /** Vale mientras se mantiene apretado el botón de irse. */
  leave: boolean;
  move: Vector;
  aim: Vector;
  /** Dónde está el mouse, en píxeles de la pantalla del juego. Reemplaza a `aim`: la dirección sale del jugador. */
  pointer?: Vector | undefined;
}
