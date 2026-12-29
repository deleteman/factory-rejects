/** Los íconos y carteles que acompañan a algo de la sala: nada de ella los tapa. */
export const SIGN_DEPTH = 80_000;
/** Encima de todo lo que hay en la sala. */
export const HUD_DEPTH = 100_000;

export const COLORS = {
  // El verde queda solo para la vida.
  health: 0x5fd35f,
  shots: 0xf2e8d0,
  warning: 0xff3b3b,
} as const;

/** Lo que falta o no se puede usar se apaga. */
export const DIMMED_ALPHA = 0.35;
