/** Los números de daño. Las balas enemigas van por encima: esquivar es más importante que leer. */
export const DAMAGE_DEPTH = 70_000;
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

/** Lo que falta o no se puede usar se apaga. */
export const DIMMED_ALPHA = 0.35;
