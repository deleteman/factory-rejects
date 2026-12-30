import type { GameContent } from './schemas';

/** Contenido fijo para las pruebas: ajustar el balance en `content/` no las rompe. */
export const testContent: GameContent = {
  players: {
    runSpeed: 165,
    bodyRadius: 8,
    handHeight: 12,
    health: 100,
    hit: { protection: 0.5, push: 24, clearRadius: 32, clearPush: 40 },
    restartDelay: 1.5,
    stuckDelay: 1,
    comeback: {
      ...{ delay: 5, perFall: 2, most: 11, arrival: 1, markSpeed: 165, dropDuration: 0.35 },
      ...{ healthShare: 0.5, protection: 1.5, impact: { damage: 40, radius: 64 } },
    },
    startingBuild: {
      slots: [null, null, null],
      weapons: { pistol: ['nail'], smg: null, cannon: null },
    },
    jump: { airSpeed: 190, duration: 0.45, height: 36, landingSpeed: 110, landingDuration: 0.3 },
  },
  chassis: {
    pistol: { shots: 60, shotsPerSecond: 3, damageFactor: 1, critChance: 0, muzzleDistance: 24 },
    smg: { shots: 200, shotsPerSecond: 10, damageFactor: 0.35, critChance: 0, muzzleDistance: 24 },
    cannon: { shots: 16, shotsPerSecond: 0.8, damageFactor: 4, critChance: 0, muzzleDistance: 24 },
  },
  pieces: {
    nail: { type: 'projectile', speed: 600, damage: 10, radius: 3 },
    saw: { type: 'projectile', speed: 430, damage: 10, radius: 8, pierces: true },
    acid: {
      ...{ type: 'projectile', speed: 520, damage: 5, radius: 5 },
      corrosion: { damage: 5, duration: 3 },
      puddle: 'acid',
    },
    lava: { type: 'projectile', speed: 430, damage: 20, radius: 5, puddle: 'lava' },
    blast: { type: 'explosion', damage: 15, radius: 40, push: 32 },
    bounce: { type: 'modifier', bounces: 3 },
    magnet: { type: 'modifier', homing: { range: 160, turn: 270 } },
    giant: { type: 'modifier', damageFactor: 1.5, sizeFactor: 1.75, knockback: 12 },
    double: { type: 'multiplier', copies: 2 },
    onHit: { type: 'trigger', on: 'hit' },
    onKill: { type: 'trigger', on: 'kill' },
  },
  chain: { fan: 8, hitTurn: 45, critFactor: 2, weakNail: { speed: 600, damage: 5, radius: 3 } },
  covers: { health: 40, explosive: { damage: 40, radius: 64, push: 48, fuse: 0.1 } },
  enemies: {
    kinds: {
      rat: {
        health: 20,
        bodyRadius: 8,
        body: { width: 20, height: 26 },
        runSpeed: 120,
        blastPush: 24,
        puddle: 'small',
        weaponDrop: 0,
        healthDrop: 0,
        hop: { warning: 0.5, duration: 0.4, height: 30 },
        touch: { damage: 10 },
        crushable: true,
      },
    },
  },
  // Nadie: cada prueba que los necesita los pone.
  waves: { enterWith: 2, delay: 1.5, points: 1, spread: 24, perPlayer: 0.5, kinds: {} },
  puddles: {
    interval: 0.1,
    limit: 8,
    sizes: {
      small: { width: 26, height: 16 },
      medium: { width: 40, height: 23 },
      large: { width: 57, height: 33 },
    },
    kinds: {
      acid: { duration: 4, damage: { enemies: 10, players: 5 }, slow: 0.4 },
      lava: { duration: 2.5, damage: { enemies: 40, players: 12 }, lightsBarrels: true },
    },
  },
  streak: {
    sharedWindow: 2,
    levels: {
      x1: { from: 1, time: 2.5, cutTo: 0, pieces: { one: 70, two: 25, three: 5 } },
      x2: { from: 6, time: 2, cutTo: 0, pieces: { one: 35, two: 50, three: 15 } },
      x3: { from: 14, time: 1.5, cutTo: 6, pieces: { one: 15, two: 45, three: 40 } },
    },
  },
  floorWeapons: {
    interval: 15,
    limit: 8,
    bodyRadius: 8,
    pickup: { distance: 20, height: 20 },
    fall: { launch: 200, gravity: 640, bounciness: 0.45, spread: 40 },
    basic: { delay: 1.5, pieces: ['nail'], shots: 15, distance: 24, fallHeight: 80 },
  },
  healthDrops: { heal: 20, duration: 6, bodyRadius: 6, pickup: { distance: 20, height: 20 } },
  throwing: {
    distance: 144,
    duration: 0.35,
    arc: 28,
    radius: 8,
    damageShare: 0.6,
    executions: 8,
    returnDuration: 0.5,
  },
  hazards: {
    belt: { speed: 60 },
    press: { interval: 3, warning: 0.8, damage: { enemies: 100, players: 30 } },
  },
  room: {
    width: 640,
    height: 360,
    floor: { cellWidth: 32, cellHeight: 24, columns: 20, sprites: [], cells: [] },
    platforms: { height: 24, cells: [], areas: [] },
    walls: [],
    covers: [],
    decorations: [],
    hazards: [],
    playerSpawns: [
      { x: 128, y: 180 },
      { x: 256, y: 180 },
      { x: 384, y: 180 },
      { x: 512, y: 180 },
    ],
    enemySpawns: [{ x: 40, y: 40 }],
  },
};
