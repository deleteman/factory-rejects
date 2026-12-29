import { defineConfig } from 'vitest/config';
import { contentPlugin } from './tools/content/content-plugin.ts';
import { replaysPlugin } from './tools/replays/replays-plugin.ts';
import { roomsPlugin } from './tools/tiled/rooms-plugin.ts';
import { spritesPlugin } from './tools/sprites/sprites-plugin.ts';

export default defineConfig({
  plugins: [contentPlugin(), roomsPlugin(), spritesPlugin(), replaysPlugin()],
  // Phaser pesa más de 500 kB por sí solo: el aviso por defecto saltaría siempre.
  build: { target: 'es2023', chunkSizeWarningLimit: 2000 },
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'tools/**/*.test.ts'],
    coverage: {
      include: ['src/core/**/*.ts'],
      exclude: ['**/*.test.ts'],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
    },
  },
});
