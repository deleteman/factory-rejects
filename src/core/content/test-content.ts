import type { GameContent } from './schemas';

/** Contenido fijo para las pruebas: ajustar el balance en `content/` no las rompe. */
export const testContent: GameContent = {
  players: {
    runSpeed: 165,
    bodyRadius: 8,
    jump: { airSpeed: 190, duration: 0.45, height: 36, landingSpeed: 110, landingDuration: 0.3 },
  },
  testRoom: { width: 640, height: 360 },
};
