// Game state
export const GameState = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  AIMING: 'AIMING',
  PROJECTILE_MOVING: 'PROJECTILE_MOVING',
  MATCH_RESOLVE: 'MATCH_RESOLVE',
  GAME_OVER: 'GAME_OVER',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  PAUSED: 'PAUSED',
} as const;
export type GameState = (typeof GameState)[keyof typeof GameState];

// Bubble colors
export const BubbleColor = {
  RED: 'RED',
  BLUE: 'BLUE',
  GREEN: 'GREEN',
  YELLOW: 'YELLOW',
  PURPLE: 'PURPLE',
  ORANGE: 'ORANGE',
} as const;
export type BubbleColor = (typeof BubbleColor)[keyof typeof BubbleColor];

// Bubble data
export interface Bubble {
  color: BubbleColor;
  x: number;
  y: number;
  row: number;
  col: number;
  scale: number;
  alpha: number;
  targetX?: number;
  targetY?: number;
  animating?: boolean;
  falling?: boolean;
  fallVelocity?: number;
  fallRotation?: number;
  rotation?: number;
}

// Projectile bubble
export interface Projectile {
  bubble: Bubble;
  vx: number;
  vy: number;
  active: boolean;
}

// Particle for effects
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
  life: number;
  maxLife: number;
}

// Floating text
export interface FloatingText {
  x: number;
  y: number;
  text: string;
  alpha: number;
  vy: number;
  color: string;
  size: number;
}

// Level configuration
export interface LevelConfig {
  id: number;
  name: string;
  rows: number;
  colors: BubbleColor[];
  targetScore: number;
  maxShots: number;
  shotsBeforeDrop: number;
  description: string;
}

// Game stats
export interface GameStats {
  score: number;
  level: number;
  shots: number;
  matches: number;
  maxCombo: number;
}

// Input position
export interface Position {
  x: number;
  y: number;
}
