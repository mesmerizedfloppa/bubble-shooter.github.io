import type { LevelConfig, BubbleColor } from './types';

// Grid settings
export const GRID_COLS = 12;
export const GRID_ROWS = 18;
export const BUBBLE_RADIUS = 22;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const GRID_WIDTH = GRID_COLS * BUBBLE_DIAMETER;
export const GRID_HEIGHT = GRID_ROWS * BUBBLE_DIAMETER;

// Game speed
export const PROJECTILE_SPEED = 900; // pixels per second
export const FALL_SPEED = 400;

// Physics
export const WALL_BOUNCE = 1;

// Animation
export const POP_ANIMATION_DURATION = 250;
export const FALL_ANIMATION_DURATION = 500;
export const STICK_ANIMATION_DURATION = 100;
export const SHAKE_DURATION = 150;
export const SHAKE_INTENSITY = 6;

// Colors mapping
export const BUBBLE_COLOR_MAP: Record<BubbleColor, string> = {
  RED: '#FF4757',
  BLUE: '#3742FA',
  GREEN: '#2ED573',
  YELLOW: '#FFA502',
  PURPLE: '#A55EEA',
  ORANGE: '#FF7F50',
};

export const BUBBLE_HIGHLIGHT_MAP: Record<BubbleColor, string> = {
  RED: '#FF6B81',
  BLUE: '#5352ED',
  GREEN: '#7BED9F',
  YELLOW: '#FFC312',
  PURPLE: '#C8A8F8',
  ORANGE: '#FFB347',
};

// Scoring
export const BASE_MATCH_SCORE = 10;
export const BONUS_PER_BUBBLE = 5;
export const FALL_BUBBLE_SCORE = 20;
export const COMBO_MULTIPLIER = 2;

// Levels
export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Начало пути',
    rows: 5,
    colors: ['RED', 'BLUE', 'GREEN', 'YELLOW'] as BubbleColor[],
    targetScore: 1000,
    maxShots: 40,
    shotsBeforeDrop: 8,
    description: 'Очистите поле от пузырей!',
  },
  {
    id: 2,
    name: 'Космический ветер',
    rows: 7,
    colors: ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE'] as BubbleColor[],
    targetScore: 2000,
    maxShots: 45,
    shotsBeforeDrop: 7,
    description: 'Новый цвет добавляет сложности',
  },
  {
    id: 3,
    name: 'Звёздный шторм',
    rows: 9,
    colors: ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE'] as BubbleColor[],
    targetScore: 3500,
    maxShots: 50,
    shotsBeforeDrop: 6,
    description: 'Все цвета в деле!',
  },
  {
    id: 4,
    name: 'Чёрная дыра',
    rows: 11,
    colors: ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE'] as BubbleColor[],
    targetScore: 5000,
    maxShots: 55,
    shotsBeforeDrop: 5,
    description: 'Пузыри приближаются!',
  },
  {
    id: 5,
    name: 'Галактический центр',
    rows: 13,
    colors: ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE'] as BubbleColor[],
    targetScore: 7500,
    maxShots: 60,
    shotsBeforeDrop: 5,
    description: 'Финальное испытание!',
  },
];

// Star thresholds (percentage of target score)
export const STAR_THRESHOLDS = {
  ONE: 0.5,
  TWO: 0.8,
  THREE: 1.0,
};
