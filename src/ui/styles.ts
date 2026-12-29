/** Los números de daño. Las balas enemigas van por encima: esquivar es más importante que leer. */
export const DAMAGE_DEPTH = 70_000;
/** Las calaveras de cada baja, en la pelea. Tampoco tapan a las balas enemigas. */
export const SKULL_DEPTH = 72_000;
/** Las balas enemigas, encima de todo lo que hay en la sala y de los efectos. */
export const ENEMY_BULLET_DEPTH = 75_000;
/** Los íconos y carteles que acompañan a algo de la sala: nada de ella los tapa. */
export const SIGN_DEPTH = 80_000;
/** Encima de todo lo que hay en la sala. */
export const HUD_DEPTH = 100_000;

export const COLORS = {
  // El verde queda solo para la vida.
  health: 0x5fd35f,
  shots: 0xf2e8d0,
  warning: 0xff3b3b,
  /** El daño que no hizo ningún jugador, como el de un barril rojo. Ninguno lleva este color. */
  nobody: 0xff6a5c,
} as const;

/** El color de cada nivel de la Streak. El rojo avisa que se corta. */
export const STREAK_COLORS = {
  x1: 0xf2e8d0,
  x2: 0xffb02e,
  x3: 0xb98cff,
  warning: COLORS.warning,
} as const;

/** Lo que falta o no se puede usar se apaga. */
export const DIMMED_ALPHA = 0.35;
