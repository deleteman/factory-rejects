import type { GameContent } from './schemas';

/** Contenido fijo para las pruebas: ajustar el balance en `content/` no las rompe. */
export const testContent: GameContent = {
  players: {
    runSpeed: 165,
    bodyRadius: 8,
    jump: { airSpeed: 190, duration: 0.45, height: 36, landingSpeed: 110, landingDuration: 0.3 },
  },
  room: {
    width: 640,
    height: 360,
    floor: { cellWidth: 32, cellHeight: 24, columns: 20, sprites: [], cells: [] },
    platforms: { height: 24, cells: [], areas: [] },
    walls: [],
    covers: [],
    decorations: [],
    playerSpawns: [
      { x: 128, y: 180 },
      { x: 256, y: 180 },
      { x: 384, y: 180 },
      { x: 512, y: 180 },
    ],
  },
};
