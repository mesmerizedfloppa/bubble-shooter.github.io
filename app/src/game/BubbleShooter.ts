import type {
  BubbleColor,
  Bubble,
  Projectile,
  Particle,
  FloatingText,
  GameStats,
  Position,
  LevelConfig,
} from './types';
import { GameState } from './types';
import {
  GRID_COLS,
  GRID_ROWS,
  BUBBLE_RADIUS,
  BUBBLE_DIAMETER,
  PROJECTILE_SPEED,
  BUBBLE_COLOR_MAP,
  BUBBLE_HIGHLIGHT_MAP,
  BASE_MATCH_SCORE,
  BONUS_PER_BUBBLE,
  FALL_BUBBLE_SCORE,
  COMBO_MULTIPLIER,
  LEVELS,
  STAR_THRESHOLDS,
  SHAKE_DURATION,
  SHAKE_INTENSITY,
} from './constants';

// Sound effects using Web Audio API
class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;

  init() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
  }

  setEnabled(val: boolean) {
    this.enabled = val;
  }

  isEnabled() {
    return this.enabled;
  }

  playShoot() {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.1);
  }

  playPop(count: number) {
    if (!this.enabled || !this.ctx) return;
    const baseFreq = 500 + count * 50;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, this.ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playStick() {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.05);
  }

  playFall() {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.3);
  }

  playWin() {
    if (!this.enabled || !this.ctx) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + i * 0.12);
      gain.gain.setValueAtTime(0.12, this.ctx!.currentTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx!.currentTime + i * 0.12 + 0.2);
      osc.start(this.ctx!.currentTime + i * 0.12);
      osc.stop(this.ctx!.currentTime + i * 0.12 + 0.2);
    });
  }

  playLose() {
    if (!this.enabled || !this.ctx) return;
    const notes = [400, 350, 300, 200];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + i * 0.2);
      gain.gain.setValueAtTime(0.08, this.ctx!.currentTime + i * 0.2);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx!.currentTime + i * 0.2 + 0.3);
      osc.start(this.ctx!.currentTime + i * 0.2);
      osc.stop(this.ctx!.currentTime + i * 0.2 + 0.3);
    });
  }

  playDrop() {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.2);
  }
}

export class BubbleShooter {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private state: GameState = GameState.MENU;
  private grid: (Bubble | null)[][] = [];
  private projectile: Projectile | null = null;
  private nextBubble: BubbleColor | null = null;
  private currentBubble: BubbleColor | null = null;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private stats: GameStats;
  private currentLevel: LevelConfig = LEVELS[0];
  private shotsSinceDrop = 0;
  private shakeTimer = 0;
  private shakeX = 0;
  private shakeY = 0;
  private fallingBubbles: Bubble[] = [];
  private gridOffsetX = 0;
  private gridOffsetY = 0;
  private aimAngle = -Math.PI / 2;
  private isAiming = false;
  private mousePos: Position = { x: 0, y: 0 };
  private images: Record<string, HTMLImageElement> = {};
  private imagesLoaded = false;
  private animationId = 0;
  private lastTime = 0;
  private combo = 0;
  private onStateChange?: (state: GameState) => void;
  private onStatsUpdate?: (stats: GameStats) => void;
  public soundManager = new SoundManager();
  private bgStars: { x: number; y: number; size: number; alpha: number; speed: number }[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.stats = this.initStats();
    this.initBgStars();
    this.loadImages();
    this.resize();
    this.initInput();
  }

  private initStats(): GameStats {
    return {
      score: 0,
      level: 1,
      shots: 0,
      matches: 0,
      maxCombo: 0,
    };
  }

  private initBgStars() {
    this.bgStars = [];
    for (let i = 0; i < 80; i++) {
      this.bgStars.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.8 + 0.2,
        speed: Math.random() * 0.2 + 0.05,
      });
    }
  }

  private loadImages() {
    const imageSources: Record<string, string> = {
      bg: '/bg_space.jpg',
      window: '/window_frame.png',
      launcher: '/launcher.png',
    };

    let loaded = 0;
    const total = Object.keys(imageSources).length;

    for (const [key, src] of Object.entries(imageSources)) {
      const img = new Image();
      img.onload = () => {
        loaded++;
        if (loaded >= total) {
          this.imagesLoaded = true;
        }
      };
      img.onerror = () => {
        loaded++;
        if (loaded >= total) {
          this.imagesLoaded = true;
        }
      };
      img.src = src;
      this.images[key] = img;
    }
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);

    // Center the grid
    const gridW = GRID_COLS * BUBBLE_DIAMETER;
    this.gridOffsetX = (rect.width - gridW) / 2;
    this.gridOffsetY = 60;
  }

  private initInput() {
    // Mouse events
    this.canvas.addEventListener('mousemove', (e) => this.handleMove(e));
    this.canvas.addEventListener('mousedown', (e) => this.handleDown(e));
    this.canvas.addEventListener('mouseup', () => this.handleUp());

    // Touch events
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      this.handleTouchMove(e);
    }, { passive: false });
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.handleTouchStart(e);
    }, { passive: false });
    this.canvas.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.handleUp();
    }, { passive: false });
  }

  private getCanvasPos(e: MouseEvent): Position {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private handleMove(e: MouseEvent) {
    this.mousePos = this.getCanvasPos(e);
    if (this.state === GameState.PLAYING) {
      this.updateAimAngle();
    }
  }

  private handleTouchMove(e: TouchEvent) {
    const touch = e.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    this.mousePos = {
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    };
    if (this.state === GameState.PLAYING) {
      this.updateAimAngle();
    }
  }

  private handleDown(e: MouseEvent) {
    this.mousePos = this.getCanvasPos(e);
    if (this.state === GameState.PLAYING) {
      this.isAiming = true;
      this.soundManager.init();
      this.updateAimAngle();
    }
  }

  private handleTouchStart(e: TouchEvent) {
    const touch = e.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    this.mousePos = {
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    };
    if (this.state === GameState.PLAYING) {
      this.isAiming = true;
      this.soundManager.init();
      this.updateAimAngle();
    }
  }

  private handleUp() {
    if (this.state === GameState.PLAYING && this.isAiming) {
      this.shoot();
      this.isAiming = false;
    }
  }

  private updateAimAngle() {
    const launcherX = this.gridOffsetX + (GRID_COLS * BUBBLE_DIAMETER) / 2;
    const launcherY = this.gridOffsetY + GRID_ROWS * BUBBLE_DIAMETER + 30;
    this.aimAngle = Math.atan2(
      this.mousePos.y - launcherY,
      this.mousePos.x - launcherX
    );
    // Clamp angle to prevent shooting too low
    if (this.aimAngle > -0.2) this.aimAngle = -0.2;
    if (this.aimAngle < -Math.PI + 0.2) this.aimAngle = -Math.PI + 0.2;
  }

  setCallbacks(onStateChange: (state: GameState) => void, onStatsUpdate: (stats: GameStats) => void) {
    this.onStateChange = onStateChange;
    this.onStatsUpdate = onStatsUpdate;
  }

  startLevel(levelId: number) {
    const level = LEVELS.find(l => l.id === levelId);
    if (!level) return;
    this.currentLevel = level;
    this.stats.level = levelId;
    this.stats.shots = 0;
    this.stats.matches = 0;
    this.stats.maxCombo = 0;
    this.shotsSinceDrop = 0;
    this.combo = 0;
    this.projectile = null;
    this.particles = [];
    this.floatingTexts = [];
    this.fallingBubbles = [];
    this.isAiming = false;
    this.initGrid();
    this.currentBubble = this.getRandomColor();
    this.nextBubble = this.getRandomColor();
    this.setState(GameState.PLAYING);
    this.notifyStatsUpdate();
  }

  private initGrid() {
    this.grid = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      this.grid[row] = [];
      for (let col = 0; col < GRID_COLS; col++) {
        if (row < this.currentLevel.rows) {
          const color = this.currentLevel.colors[Math.floor(Math.random() * this.currentLevel.colors.length)];
          this.grid[row][col] = {
            color,
            x: this.getBubbleX(row, col),
            y: this.getBubbleY(row),
            row,
            col,
            scale: 0,
            alpha: 1,
            animating: true,
            rotation: 0,
          };
          // Animate in
          setTimeout(() => {
            if (this.grid[row] && this.grid[row][col]) {
              this.grid[row][col]!.scale = 1;
              this.grid[row][col]!.animating = false;
            }
          }, row * 50 + col * 20);
        } else {
          this.grid[row][col] = null;
        }
      }
    }
  }

  private getBubbleX(row: number, col: number): number {
    const offsetX = (row % 2) * BUBBLE_RADIUS;
    return this.gridOffsetX + col * BUBBLE_DIAMETER + BUBBLE_RADIUS + offsetX;
  }

  private getBubbleY(row: number): number {
    return this.gridOffsetY + row * (BUBBLE_DIAMETER * 0.866) + BUBBLE_RADIUS;
  }

  private getRandomColor(): BubbleColor {
    const availableColors = this.getAvailableColors();
    if (availableColors.length === 0) {
      return this.currentLevel.colors[0];
    }
    return availableColors[Math.floor(Math.random() * availableColors.length)];
  }

  private getAvailableColors(): BubbleColor[] {
    const colors = new Set<BubbleColor>();
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const bubble = this.grid[row][col];
        if (bubble) {
          colors.add(bubble.color);
        }
      }
    }
    return Array.from(colors);
  }

  private shoot() {
    if (!this.currentBubble || this.projectile?.active) return;

    const launcherX = this.gridOffsetX + (GRID_COLS * BUBBLE_DIAMETER) / 2;
    const launcherY = this.gridOffsetY + GRID_ROWS * BUBBLE_DIAMETER * 0.866 + 40;

    const bubble: Bubble = {
      color: this.currentBubble,
      x: launcherX,
      y: launcherY,
      row: -1,
      col: -1,
      scale: 1,
      alpha: 1,
      rotation: 0,
    };

    this.projectile = {
      bubble,
      vx: Math.cos(this.aimAngle) * PROJECTILE_SPEED,
      vy: Math.sin(this.aimAngle) * PROJECTILE_SPEED,
      active: true,
    };

    this.stats.shots++;
    this.shotsSinceDrop++;
    this.soundManager.playShoot();
    this.setState(GameState.PROJECTILE_MOVING);
    this.notifyStatsUpdate();

    // Check for ceiling drop
    if (this.shotsSinceDrop >= this.currentLevel.shotsBeforeDrop) {
      this.shotsSinceDrop = 0;
    }
  }

  private update(dt: number) {
    // Update shake
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt * 1000;
      this.shakeX = (Math.random() - 0.5) * SHAKE_INTENSITY * 2;
      this.shakeY = (Math.random() - 0.5) * SHAKE_INTENSITY * 2;
      if (this.shakeTimer <= 0) {
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }

    // Update particles
    this.updateParticles(dt);

    // Update floating texts
    this.updateFloatingTexts(dt);

    // Update falling bubbles
    this.updateFallingBubbles(dt);

    // Update projectile
    if (this.state === GameState.PROJECTILE_MOVING && this.projectile?.active) {
      this.updateProjectile(dt);
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt; // gravity
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.alpha -= dt * 1.5;
      if (ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private updateFallingBubbles(dt: number) {
    for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
      const b = this.fallingBubbles[i];
      b.fallVelocity = (b.fallVelocity || 0) + 800 * dt;
      b.y += b.fallVelocity * dt;
      b.x += Math.sin(b.y * 0.05) * 0.5;
      b.fallRotation = (b.fallRotation || 0) + dt * 5;
      b.rotation = b.fallRotation;
      b.alpha -= dt * 0.8;
      if (b.alpha <= 0 || b.y > this.canvas.height / window.devicePixelRatio + 100) {
        this.fallingBubbles.splice(i, 1);
      }
    }
  }

  private updateProjectile(dt: number) {
    if (!this.projectile) return;

    const p = this.projectile;

    // Move
    p.bubble.x += p.vx * dt;
    p.bubble.y += p.vy * dt;

    // Wall bounce
    const leftWall = this.gridOffsetX + BUBBLE_RADIUS;
    const rightWall = this.gridOffsetX + GRID_COLS * BUBBLE_DIAMETER - BUBBLE_RADIUS;

    if (p.bubble.x <= leftWall) {
      p.bubble.x = leftWall;
      p.vx = Math.abs(p.vx);
    } else if (p.bubble.x >= rightWall) {
      p.bubble.x = rightWall;
      p.vx = -Math.abs(p.vx);
    }

    // Check collision with grid bubbles
    let collided = false;
    for (let row = 0; row < GRID_ROWS && !collided; row++) {
      for (let col = 0; col < GRID_COLS && !collided; col++) {
        const gridBubble = this.grid[row][col];
        if (gridBubble) {
          const dx = p.bubble.x - gridBubble.x;
          const dy = p.bubble.y - gridBubble.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < BUBBLE_DIAMETER * 0.85) {
            collided = true;
            this.stickProjectile(row, col);
            break;
          }
        }
      }
    }

    // Check ceiling collision
    if (!collided && p.bubble.y <= this.gridOffsetY + BUBBLE_RADIUS) {
      this.stickToCeiling();
    }

    // Check if out of bounds (shouldn't happen but safety)
    if (p.bubble.y > this.canvas.height / (window.devicePixelRatio || 1) + 100) {
      p.active = false;
      this.projectile = null;
      this.nextTurn();
    }
  }

  private stickProjectile(nearRow: number, _nearCol: number) {
    if (!this.projectile) return;

    // Find the best empty grid cell
    let bestRow = -1;
    let bestCol = -1;
    let bestDist = Infinity;

    // Check nearby cells
    const checkRows = [nearRow - 1, nearRow, nearRow + 1];
    const colsInRow = Array.from({ length: GRID_COLS }, (_, i) => i);

    for (const row of checkRows) {
      if (row < 0 || row >= GRID_ROWS) continue;
      for (const col of colsInRow) {
        if (this.grid[row][col]) continue;
        const cellX = this.getBubbleX(row, col);
        const cellY = this.getBubbleY(row);
        const dx = this.projectile.bubble.x - cellX;
        const dy = this.projectile.bubble.y - cellY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < bestDist) {
          bestDist = dist;
          bestRow = row;
          bestCol = col;
        }
      }
    }

    if (bestRow >= 0 && bestCol >= 0) {
      this.projectile.bubble.row = bestRow;
      this.projectile.bubble.col = bestCol;
      this.projectile.bubble.x = this.getBubbleX(bestRow, bestCol);
      this.projectile.bubble.y = this.getBubbleY(bestRow);
      this.projectile.bubble.scale = 1;
      this.grid[bestRow][bestCol] = this.projectile.bubble;
      this.projectile.active = false;
      this.projectile = null;
      this.soundManager.playStick();
      this.checkMatches(bestRow, bestCol);
    }
  }

  private stickToCeiling() {
    if (!this.projectile) return;

    const row = 0;
    let bestCol = -1;
    let bestDist = Infinity;

    const colsInRow = Array.from({ length: GRID_COLS }, (_, i) => i);
    for (const col of colsInRow) {
      if (this.grid[row][col]) continue;
      const cellX = this.getBubbleX(row, col);
      const dx = this.projectile.bubble.x - cellX;
      const dist = Math.abs(dx);
      if (dist < bestDist) {
        bestDist = dist;
        bestCol = col;
      }
    }

    if (bestCol >= 0) {
      this.projectile.bubble.row = row;
      this.projectile.bubble.col = bestCol;
      this.projectile.bubble.x = this.getBubbleX(row, bestCol);
      this.projectile.bubble.y = this.getBubbleY(row);
      this.projectile.bubble.scale = 1;
      this.grid[row][bestCol] = this.projectile.bubble;
      this.projectile.active = false;
      this.projectile = null;
      this.soundManager.playStick();
      this.checkMatches(row, bestCol);
    }
  }

  private checkMatches(row: number, col: number) {
    const bubble = this.grid[row][col];
    if (!bubble) {
      this.nextTurn();
      return;
    }

    // Find connected bubbles of the same color using BFS
    const matches = this.findMatches(row, col, bubble.color);

    if (matches.length >= 3) {
      // Remove matched bubbles
      this.combo++;
      if (this.combo > this.stats.maxCombo) {
        this.stats.maxCombo = this.combo;
      }

      const score = this.calculateMatchScore(matches.length, this.combo);
      this.stats.score += score;
      this.stats.matches++;

      // Show floating text
      const centerX = matches.reduce((sum, m) => sum + this.grid[m.row][m.col]!.x, 0) / matches.length;
      const centerY = matches.reduce((sum, m) => sum + this.grid[m.row][m.col]!.y, 0) / matches.length;
      this.addFloatingText(centerX, centerY, `+${score}`, this.combo > 1 ? '#FFD700' : '#FFFFFF', this.combo > 1 ? 28 : 22);

      if (this.combo > 1) {
        this.addFloatingText(centerX, centerY - 30, `Комбо x${this.combo}!`, '#FF6B6B', 24);
      }

      this.soundManager.playPop(matches.length);

      for (const match of matches) {
        const b = this.grid[match.row][match.col];
        if (b) {
          this.spawnParticles(b.x, b.y, BUBBLE_COLOR_MAP[b.color], 6);
          this.grid[match.row][match.col] = null;
        }
      }

      // Check for floating (disconnected) bubbles
      const floating = this.findFloatingBubbles();
      if (floating.length > 0) {
        const fallScore = floating.length * FALL_BUBBLE_SCORE * (this.combo > 1 ? COMBO_MULTIPLIER : 1);
        this.stats.score += fallScore;

        for (const f of floating) {
          const b = this.grid[f.row][f.col];
          if (b) {
            b.falling = true;
            b.fallVelocity = -100 - Math.random() * 100;
            b.fallRotation = 0;
            this.fallingBubbles.push(b);
            this.grid[f.row][f.col] = null;
          }
        }

        this.soundManager.playFall();

        if (fallScore > 0) {
          const fx = this.fallingBubbles[this.fallingBubbles.length - 1]?.x || centerX;
          const fy = this.fallingBubbles[this.fallingBubbles.length - 1]?.y || centerY;
          this.addFloatingText(fx, fy, `+${fallScore}`, '#7BED9F', 20);
        }
      }

      this.notifyStatsUpdate();

      // Check win condition
      if (this.isGridEmpty()) {
        this.handleWin();
        return;
      }

      // Check if target score reached
      if (this.stats.score >= this.currentLevel.targetScore) {
        this.handleWin();
        return;
      }

      setTimeout(() => this.nextTurn(), 200);
    } else {
      this.combo = 0;
      this.nextTurn();
    }
  }

  private findMatches(startRow: number, startCol: number, color: BubbleColor): { row: number; col: number }[] {
    const visited = new Set<string>();
    const matches: { row: number; col: number }[] = [];
    const queue: { row: number; col: number }[] = [{ row: startRow, col: startCol }];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const key = `${current.row},${current.col}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const bubble = this.grid[current.row]?.[current.col];
      if (!bubble || bubble.color !== color) continue;

      matches.push(current);

      // Check all 6 neighbors (hex grid)
      const neighbors = this.getNeighbors(current.row, current.col);
      for (const n of neighbors) {
        const nKey = `${n.row},${n.col}`;
        if (!visited.has(nKey)) {
          queue.push(n);
        }
      }
    }

    return matches;
  }

  private getNeighbors(row: number, col: number): { row: number; col: number }[] {
    const isEvenRow = row % 2 === 0;
    const offsets = isEvenRow
      ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
      : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];

    const neighbors: { row: number; col: number }[] = [];
    for (const [dr, dc] of offsets) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
        neighbors.push({ row: nr, col: nc });
      }
    }
    return neighbors;
  }

  private findFloatingBubbles(): { row: number; col: number }[] {
    const connected = new Set<string>();

    // Start BFS from all bubbles in row 0
    const queue: { row: number; col: number }[] = [];
    for (let col = 0; col < GRID_COLS; col++) {
      if (this.grid[0][col]) {
        queue.push({ row: 0, col });
        connected.add(`0,${col}`);
      }
    }

    while (queue.length > 0) {
      const current = queue.shift()!;
      const neighbors = this.getNeighbors(current.row, current.col);
      for (const n of neighbors) {
        const key = `${n.row},${n.col}`;
        if (!connected.has(key) && this.grid[n.row][n.col]) {
          connected.add(key);
          queue.push(n);
        }
      }
    }

    // Find all bubbles not in connected set
    const floating: { row: number; col: number }[] = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        if (this.grid[row][col] && !connected.has(`${row},${col}`)) {
          floating.push({ row, col });
        }
      }
    }

    return floating;
  }

  private calculateMatchScore(matchCount: number, combo: number): number {
    let score = BASE_MATCH_SCORE + (matchCount - 3) * BONUS_PER_BUBBLE;
    if (combo > 1) {
      score *= COMBO_MULTIPLIER * (combo - 1);
    }
    return Math.round(score);
  }

  private spawnParticles(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 100 + Math.random() * 200;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        alpha: 1,
        size: 3 + Math.random() * 4,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, size: number) {
    this.floatingTexts.push({
      x,
      y,
      text,
      alpha: 1,
      vy: -80,
      color,
      size,
    });
  }

  private isGridEmpty(): boolean {
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        if (this.grid[row][col]) return false;
      }
    }
    return true;
  }

  private checkGameOver(): boolean {
    // Check if any bubble is below the danger line
    const dangerRow = GRID_ROWS - 2;
    for (let row = dangerRow; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        if (this.grid[row][col]) return true;
      }
    }
    // Also check if max shots reached
    if (this.stats.shots >= this.currentLevel.maxShots && !this.isGridEmpty()) {
      // Only game over if target score not reached
      if (this.stats.score < this.currentLevel.targetScore) {
        return true;
      }
    }
    return false;
  }

  private nextTurn() {
    // Check for game over
    if (this.checkGameOver()) {
      this.handleGameOver();
      return;
    }

    // Drop ceiling if needed
    if (this.shotsSinceDrop === 0) {
      this.dropCeiling();
    }

    // Prepare next bubble
    this.currentBubble = this.nextBubble;
    this.nextBubble = this.getRandomColor();

    // If no valid colors available, pick from level colors
    if (!this.currentBubble) {
      this.currentBubble = this.currentLevel.colors[0];
    }
    if (!this.nextBubble) {
      this.nextBubble = this.currentLevel.colors[0];
    }

    this.setState(GameState.PLAYING);
  }

  private dropCeiling() {
    // Move all bubbles down by one row
    for (let row = GRID_ROWS - 1; row > 0; row--) {
      for (let col = 0; col < GRID_COLS; col++) {
        this.grid[row][col] = this.grid[row - 1][col];
        if (this.grid[row][col]) {
          this.grid[row][col]!.row = row;
          this.grid[row][col]!.y = this.getBubbleY(row);
        }
      }
    }

    // Add new row at top
    for (let col = 0; col < GRID_COLS; col++) {
      const color = this.currentLevel.colors[Math.floor(Math.random() * this.currentLevel.colors.length)];
      this.grid[0][col] = {
        color,
        x: this.getBubbleX(0, col),
        y: this.getBubbleY(0),
        row: 0,
        col,
        scale: 0,
        alpha: 1,
        animating: true,
        rotation: 0,
      };
      setTimeout(() => {
        if (this.grid[0] && this.grid[0][col]) {
          this.grid[0][col]!.scale = 1;
        }
      }, 50);
    }

    this.shakeTimer = SHAKE_DURATION;
    this.soundManager.playDrop();
  }

  private handleWin() {
    this.soundManager.playWin();
    this.setState(GameState.LEVEL_COMPLETE);
  }

  private handleGameOver() {
    this.soundManager.playLose();
    this.setState(GameState.GAME_OVER);
  }

  private setState(newState: GameState) {
    this.state = newState;
    this.onStateChange?.(newState);
  }

  private notifyStatsUpdate() {
    this.onStatsUpdate?.({ ...this.stats });
  }

  getState() {
    return this.state;
  }

  getStats() {
    return { ...this.stats };
  }

  getCurrentLevel() {
    return this.currentLevel;
  }

  getStars(): number {
    const ratio = this.stats.score / this.currentLevel.targetScore;
    if (ratio >= STAR_THRESHOLDS.THREE) return 3;
    if (ratio >= STAR_THRESHOLDS.TWO) return 2;
    if (ratio >= STAR_THRESHOLDS.ONE) return 1;
    return 0;
  }

  pause() {
    if (this.state === GameState.PLAYING || this.state === GameState.AIMING) {
      this.setState(GameState.PAUSED);
    }
  }

  resume() {
    if (this.state === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
    }
  }

  // Rendering
  render(timestamp: number) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    if (this.state !== GameState.PAUSED && this.state !== GameState.MENU) {
      this.update(dt);
    }

    const ctx = this.ctx;
    const w = this.canvas.width / (window.devicePixelRatio || 1);
    const h = this.canvas.height / (window.devicePixelRatio || 1);

    ctx.clearRect(0, 0, w, h);

    // Apply shake offset
    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    // Draw background
    this.drawBackground(ctx, w, h);

    // Draw game elements if not in menu
    if (this.state !== GameState.MENU) {
      // Draw window frame
      this.drawWindowFrame(ctx, w, h);

      // Draw grid bubbles
      this.drawGrid(ctx);

      // Draw projectile
      if (this.projectile?.active) {
        this.drawBubble(ctx, this.projectile.bubble);
      }

      // Draw falling bubbles
      for (const b of this.fallingBubbles) {
        this.drawBubble(ctx, b);
      }

      // Draw launcher
      this.drawLauncher(ctx);

      // Draw aim line
      if ((this.state === GameState.PLAYING || this.state === GameState.AIMING) && this.isAiming) {
        this.drawAimLine(ctx);
      }

      // Draw particles
      this.drawParticles(ctx);

      // Draw floating texts
      this.drawFloatingTexts(ctx);
    }

    ctx.restore();

    this.animationId = requestAnimationFrame((t) => this.render(t));
  }

  private drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Draw bg image or fallback
    if (this.imagesLoaded && this.images.bg && this.images.bg.complete) {
      ctx.drawImage(this.images.bg, 0, 0, w, h);
    } else {
      // Fallback gradient
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0a0a2e');
      grad.addColorStop(0.5, '#1a1a4e');
      grad.addColorStop(1, '#0a0a2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Draw animated stars
    for (const star of this.bgStars) {
      star.alpha += Math.sin(Date.now() * 0.001 * star.speed) * 0.01;
      ctx.globalAlpha = Math.max(0.1, Math.min(1, star.alpha));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawWindowFrame(ctx: CanvasRenderingContext2D, _w: number, _h: number) {
    // Draw the game area background (dark transparent)
    const gridW = GRID_COLS * BUBBLE_DIAMETER;
    const gridH = GRID_ROWS * BUBBLE_DIAMETER * 0.866;
    const frameX = this.gridOffsetX - 10;
    const frameY = this.gridOffsetY - 10;
    const frameW = gridW + 20;
    const frameH = gridH + 20;

    // Draw semi-transparent background
    ctx.fillStyle = 'rgba(10, 10, 40, 0.6)';
    ctx.beginPath();
    ctx.roundRect(frameX, frameY, frameW, frameH, 16);
    ctx.fill();

    // Draw window frame image
    if (this.imagesLoaded && this.images.window && this.images.window.complete) {
      ctx.drawImage(this.images.window, frameX - 30, frameY - 30, frameW + 60, frameH + 60);
    }

    // Draw border glow
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(frameX, frameY, frameW, frameH, 16);
    ctx.stroke();
  }

  private drawGrid(ctx: CanvasRenderingContext2D) {
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const bubble = this.grid[row][col];
        if (bubble) {
          this.drawBubble(ctx, bubble);
        }
      }
    }
  }

  private drawBubble(ctx: CanvasRenderingContext2D, bubble: Bubble) {
    const r = BUBBLE_RADIUS * bubble.scale;
    if (r <= 0) return;

    ctx.save();
    ctx.globalAlpha = bubble.alpha;
    ctx.translate(bubble.x, bubble.y);
    if (bubble.rotation) {
      ctx.rotate(bubble.rotation);
    }

    // Main circle with gradient
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, BUBBLE_HIGHLIGHT_MAP[bubble.color]);
    grad.addColorStop(0.5, BUBBLE_COLOR_MAP[bubble.color]);
    grad.addColorStop(1, this.darkenColor(BUBBLE_COLOR_MAP[bubble.color], 0.3));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Specular highlight
    const hlGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 0, -r * 0.35, -r * 0.35, r * 0.5);
    hlGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    hlGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Small shine dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 3, r * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Outer glow
    ctx.strokeStyle = BUBBLE_HIGHLIGHT_MAP[bubble.color];
    ctx.globalAlpha = bubble.alpha * 0.4;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawLauncher(ctx: CanvasRenderingContext2D) {
    const centerX = this.gridOffsetX + (GRID_COLS * BUBBLE_DIAMETER) / 2;
    const centerY = this.gridOffsetY + GRID_ROWS * BUBBLE_DIAMETER * 0.866 + 45;

    // Draw launcher image
    if (this.imagesLoaded && this.images.launcher && this.images.launcher.complete) {
      const size = 100;
      ctx.drawImage(this.images.launcher, centerX - size / 2, centerY - size / 2 + 10, size, size);
    } else {
      // Fallback launcher
      ctx.fillStyle = '#444';
      ctx.beginPath();
      ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw current bubble
    if (this.currentBubble && this.state === GameState.PLAYING && !this.projectile?.active) {
      const bubble: Bubble = {
        color: this.currentBubble,
        x: centerX,
        y: centerY - 5,
        row: -1,
        col: -1,
        scale: 1,
        alpha: 1,
        rotation: 0,
      };
      this.drawBubble(ctx, bubble);
    }

    // Draw next bubble preview (smaller, to the side)
    if (this.nextBubble) {
      const previewX = centerX + 55;
      const previewY = centerY + 15;
      const previewBubble: Bubble = {
        color: this.nextBubble,
        x: previewX,
        y: previewY,
        row: -1,
        col: -1,
        scale: 0.6,
        alpha: 0.7,
        rotation: 0,
      };
      this.drawBubble(ctx, previewBubble);

      // Label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('След.', previewX, previewY + 22);
    }
  }

  private drawAimLine(ctx: CanvasRenderingContext2D) {
    const startX = this.gridOffsetX + (GRID_COLS * BUBBLE_DIAMETER) / 2;
    const startY = this.gridOffsetY + GRID_ROWS * BUBBLE_DIAMETER * 0.866 + 40;

    // Calculate trajectory with wall bounce
    let x = startX;
    let y = startY;
    const vx = Math.cos(this.aimAngle) * 15;
    let vy = Math.sin(this.aimAngle) * 15;
    const leftWall = this.gridOffsetX + BUBBLE_RADIUS;
    const rightWall = this.gridOffsetX + GRID_COLS * BUBBLE_DIAMETER - BUBBLE_RADIUS;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(x, y);

    let bounces = 0;
    let curVx = vx;
    for (let i = 0; i < 80 && bounces < 2; i++) {
      x += curVx;
      y += vy;

      if (x <= leftWall) {
        x = leftWall;
        curVx = Math.abs(curVx);
        bounces++;
      } else if (x >= rightWall) {
        x = rightWall;
        curVx = -Math.abs(curVx);
        bounces++;
      }

      if (y < this.gridOffsetY + BUBBLE_RADIUS) break;
      ctx.lineTo(x, y);
    }

    ctx.stroke();
    ctx.setLineDash([]);

    // Draw endpoint indicator
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D) {
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = `bold ${ft.size}px Nunito, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  private darkenColor(hex: string, amount: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, ((num >> 16) & 0xff) * (1 - amount));
    const g = Math.max(0, ((num >> 8) & 0xff) * (1 - amount));
    const b = Math.max(0, (num & 0xff) * (1 - amount));
    return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  }

  start() {
    this.lastTime = performance.now();
    this.animationId = requestAnimationFrame((t) => this.render(t));
  }

  stop() {
    cancelAnimationFrame(this.animationId);
  }

  destroy() {
    this.stop();
  }
}
