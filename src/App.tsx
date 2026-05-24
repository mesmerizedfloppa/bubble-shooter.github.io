import { useEffect, useRef, useState, useCallback } from 'react';
import { BubbleShooter } from './game/BubbleShooter';
import type { GameStats, LevelConfig } from './game/types';
import { GameState } from './game/types';
import { LEVELS, STAR_THRESHOLDS } from './game/constants';
import { Play, Pause, RotateCcw, Home, Volume2, VolumeX, Star, ChevronRight, Trophy, Target, Crosshair, Info, X, Sparkles } from 'lucide-react';
import './App.css';

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<BubbleShooter | null>(null);
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    level: 1,
    shots: 0,
    matches: 0,
    maxCombo: 0,
  });
  const [currentLevel, setCurrentLevel] = useState<LevelConfig>(LEVELS[0]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showLevels, setShowLevels] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [stars, setStars] = useState(0);

  useEffect(() => {
    if (canvasRef.current && !gameRef.current) {
      const game = new BubbleShooter(canvasRef.current);
      game.setCallbacks(
        (state) => {
          setGameState(state);
          if (state === GameState.LEVEL_COMPLETE) {
            setStars(game.getStars());
          }
        },
        (s) => setStats({ ...s })
      );
      gameRef.current = game;
      game.start();

      const handleResize = () => {
        game.resize();
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        game.destroy();
      };
    }
  }, []);

  useEffect(() => {
    if (gameRef.current) {
      gameRef.current.soundManager.setEnabled(soundEnabled);
    }
  }, [soundEnabled]);

  const startLevel = useCallback((levelId: number) => {
    const level = LEVELS.find(l => l.id === levelId);
    if (level && gameRef.current) {
      setCurrentLevel(level);
      gameRef.current.startLevel(levelId);
      setShowLevels(false);
    }
  }, []);

  const togglePause = useCallback(() => {
    if (gameRef.current) {
      if (gameState === GameState.PAUSED) {
        gameRef.current.resume();
      } else if (gameState === GameState.PLAYING || gameState === GameState.AIMING) {
        gameRef.current.pause();
      }
    }
  }, [gameState]);

  const restartLevel = useCallback(() => {
    if (gameRef.current) {
      gameRef.current.startLevel(stats.level);
    }
  }, [stats.level]);

  const goToMenu = useCallback(() => {
    setGameState(GameState.MENU);
    if (gameRef.current) {
      gameRef.current.startLevel(1);
      setTimeout(() => {
        // Reset to menu state
      }, 0);
    }
  }, []);

  const nextLevel = useCallback(() => {
    const nextId = stats.level + 1;
    if (nextId <= LEVELS.length) {
      startLevel(nextId);
    } else {
      goToMenu();
    }
  }, [stats.level, startLevel, goToMenu]);

  // Keyboard shortcut for pause
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p') {
        togglePause();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [togglePause]);

  const getStarRating = (score: number, target: number): number => {
    const ratio = score / target;
    if (ratio >= STAR_THRESHOLDS.THREE) return 3;
    if (ratio >= STAR_THRESHOLDS.TWO) return 2;
    if (ratio >= STAR_THRESHOLDS.ONE) return 1;
    return 0;
  };

  return (
    <div className="game-container">
      <canvas ref={canvasRef} className="game-canvas" />

      {/* HUD - shown during gameplay */}
      {(gameState === GameState.PLAYING || gameState === GameState.AIMING || gameState === GameState.PROJECTILE_MOVING || gameState === GameState.MATCH_RESOLVE || gameState === GameState.PAUSED) && (
        <div className="hud-overlay">
          {/* Top bar */}
          <div className="hud-top">
            <div className="hud-left">
              <div className="hud-panel">
                <Target className="hud-icon" size={18} />
                <div className="hud-info">
                  <span className="hud-label">УРОВЕНЬ</span>
                  <span className="hud-value">{stats.level}</span>
                </div>
              </div>
              <div className="hud-panel">
                <Star className="hud-icon" size={18} />
                <div className="hud-info">
                  <span className="hud-label">СЧЁТ</span>
                  <span className="hud-value">{stats.score.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="hud-center">
              <div className="hud-panel target-panel">
                <Trophy className="hud-icon trophy" size={18} />
                <div className="hud-info">
                  <span className="hud-label">ЦЕЛЬ</span>
                  <span className="hud-value">{currentLevel.targetScore.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="hud-right">
              <button
                className="hud-btn"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? 'Выключить звук' : 'Включить звук'}
              >
                {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
              </button>
              <button
                className="hud-btn"
                onClick={togglePause}
                title="Пауза"
              >
                <Pause size={20} />
              </button>
            </div>
          </div>

          {/* Bottom bar - shots info */}
          <div className="hud-bottom">
            <div className="hud-panel shots-panel">
              <Crosshair className="hud-icon" size={16} />
              <span className="hud-label">Выстрелов: {stats.shots} / {currentLevel.maxShots}</span>
            </div>
            {stats.maxCombo > 1 && (
              <div className="hud-panel combo-panel">
                <Sparkles className="hud-icon sparkles" size={16} />
                <span className="hud-label">Макс. комбо: x{stats.maxCombo}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Menu */}
      {gameState === GameState.MENU && (
        <div className="menu-overlay">
          <div className="menu-content">
            <div className="menu-logo">
              <div className="logo-stars">
                <Star className="logo-star" size={32} fill="#FFD700" />
                <Star className="logo-star" size={24} fill="#FFA500" />
                <Star className="logo-star" size={28} fill="#FFD700" />
              </div>
              <h1 className="game-title">КОСМИЧЕСКИЕ ПУЗЫРИ</h1>
              <p className="game-subtitle">Bubble Shooter в космосе</p>
            </div>

            <div className="menu-buttons">
              <button
                className="menu-btn btn-primary"
                onClick={() => startLevel(1)}
              >
                <Play size={24} />
                <span>ИГРАТЬ</span>
              </button>

              <button
                className="menu-btn btn-secondary"
                onClick={() => setShowLevels(true)}
              >
                <Star size={22} />
                <span>ВЫБОР УРОВНЯ</span>
              </button>

              <button
                className="menu-btn btn-secondary"
                onClick={() => setShowTutorial(true)}
              >
                <Info size={22} />
                <span>КАК ИГРАТЬ</span>
              </button>
            </div>

            <div className="menu-footer">
              <p>HTML5 Canvas Game • JavaScript</p>
            </div>
          </div>
        </div>
      )}

      {/* Level Select */}
      {showLevels && (
        <div className="modal-overlay" onClick={() => setShowLevels(false)}>
          <div className="modal-content level-select" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowLevels(false)}>
              <X size={24} />
            </button>
            <h2 className="modal-title">Выбор уровня</h2>
            <div className="levels-grid">
              {LEVELS.map((level) => {
                const rating = getStarRating(stats.score, level.targetScore);
                return (
                  <button
                    key={level.id}
                    className={`level-card ${level.id <= stats.level ? 'unlocked' : 'locked'}`}
                    onClick={() => level.id <= stats.level + 1 ? startLevel(level.id) : undefined}
                  >
                    <div className="level-number">{level.id}</div>
                    <div className="level-name">{level.name}</div>
                    <div className="level-stars">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          size={16}
                          className={s <= rating ? 'star-filled' : 'star-empty'}
                          fill={s <= rating ? '#FFD700' : 'transparent'}
                        />
                      ))}
                    </div>
                    <div className="level-info">
                      <Target size={12} />
                      <span>{level.targetScore.toLocaleString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tutorial */}
      {showTutorial && (
        <div className="modal-overlay" onClick={() => setShowTutorial(false)}>
          <div className="modal-content tutorial" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowTutorial(false)}>
              <X size={24} />
            </button>
            <h2 className="modal-title">Как играть</h2>
            <div className="tutorial-content">
              <div className="tutorial-step">
                <div className="tutorial-icon">🎯</div>
                <div className="tutorial-text">
                  <h3>Цель игры</h3>
                  <p>Очищайте поле от пузырей, собирая группы из 3 и более одинаковых цветов.</p>
                </div>
              </div>
              <div className="tutorial-step">
                <div className="tutorial-icon">🖱️</div>
                <div className="tutorial-text">
                  <h3>Управление</h3>
                  <p>Двигайте мышью или пальцем для прицеливания. Кликните или отпустите палец для выстрела.</p>
                </div>
              </div>
              <div className="tutorial-step">
                <div className="tutorial-icon">⚡</div>
                <div className="tutorial-text">
                  <h3>Комбо</h3>
                  <p>Последовательные совпадения дают бонусные очки. Не связанные с потолком пузыри падают!</p>
                </div>
              </div>
              <div className="tutorial-step">
                <div className="tutorial-icon">⚠️</div>
                <div className="tutorial-text">
                  <h3>Осторожно</h3>
                  <p>Через несколько выстрелов потолок опускается. Не дайте пузырям коснуться низа!</p>
                </div>
              </div>
            </div>
            <button className="menu-btn btn-primary" onClick={() => setShowTutorial(false)}>
              Понятно!
            </button>
          </div>
        </div>
      )}

      {/* Pause Menu */}
      {gameState === GameState.PAUSED && (
        <div className="modal-overlay">
          <div className="modal-content pause-menu">
            <h2 className="modal-title">ПАУЗА</h2>
            <div className="pause-stats">
              <div className="pause-stat">
                <span className="pause-stat-label">Счёт</span>
                <span className="pause-stat-value">{stats.score.toLocaleString()}</span>
              </div>
              <div className="pause-stat">
                <span className="pause-stat-label">Уровень</span>
                <span className="pause-stat-value">{stats.level}</span>
              </div>
              <div className="pause-stat">
                <span className="pause-stat-label">Выстрелов</span>
                <span className="pause-stat-value">{stats.shots}</span>
              </div>
            </div>
            <div className="menu-buttons">
              <button className="menu-btn btn-primary" onClick={togglePause}>
                <Play size={22} />
                <span>ПРОДОЛЖИТЬ</span>
              </button>
              <button className="menu-btn btn-secondary" onClick={restartLevel}>
                <RotateCcw size={22} />
                <span>ЗАНОВО</span>
              </button>
              <button className="menu-btn btn-secondary" onClick={goToMenu}>
                <Home size={22} />
                <span>В МЕНЮ</span>
              </button>
              <button
                className="menu-btn btn-secondary"
                onClick={() => setSoundEnabled(!soundEnabled)}
              >
                {soundEnabled ? <Volume2 size={22} /> : <VolumeX size={22} />}
                <span>{soundEnabled ? 'ЗВУК ВКЛ' : 'ЗВУК ВЫКЛ'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Complete */}
      {gameState === GameState.LEVEL_COMPLETE && (
        <div className="modal-overlay victory">
          <div className="modal-content victory-menu">
            <div className="victory-stars">
              {[1, 2, 3].map((s, i) => (
                <Star
                  key={s}
                  size={48}
                  className={`victory-star ${s <= stars ? 'star-active' : ''}`}
                  style={{ animationDelay: `${i * 0.2}s` }}
                  fill={s <= stars ? '#FFD700' : 'transparent'}
                  stroke={s <= stars ? '#FFA500' : '#555'}
                />
              ))}
            </div>
            <h2 className="modal-title victory-title">УРОВЕНЬ ПРОЙДЕН!</h2>
            <div className="victory-stats">
              <div className="victory-stat">
                <span className="victory-stat-label">Счёт</span>
                <span className="victory-stat-value">{stats.score.toLocaleString()}</span>
              </div>
              <div className="victory-stat">
                <span className="victory-stat-label">Комбо</span>
                <span className="victory-stat-value">x{stats.maxCombo}</span>
              </div>
              <div className="victory-stat">
                <span className="victory-stat-label">Совпадений</span>
                <span className="victory-stat-value">{stats.matches}</span>
              </div>
            </div>
            <div className="menu-buttons">
              {stats.level < LEVELS.length ? (
                <button className="menu-btn btn-primary" onClick={nextLevel}>
                  <ChevronRight size={24} />
                  <span>СЛЕДУЮЩИЙ УРОВЕНЬ</span>
                </button>
              ) : (
                <button className="menu-btn btn-primary" onClick={goToMenu}>
                  <Home size={24} />
                  <span>В МЕНЮ</span>
                </button>
              )}
              <button className="menu-btn btn-secondary" onClick={restartLevel}>
                <RotateCcw size={22} />
                <span>ЗАНОВО</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over */}
      {gameState === GameState.GAME_OVER && (
        <div className="modal-overlay gameover">
          <div className="modal-content gameover-menu">
            <h2 className="modal-title gameover-title">ПОРАЖЕНИЕ</h2>
            <p className="gameover-subtitle">Пузыри достигли дна!</p>
            <div className="victory-stats">
              <div className="victory-stat">
                <span className="victory-stat-label">Счёт</span>
                <span className="victory-stat-value">{stats.score.toLocaleString()}</span>
              </div>
              <div className="victory-stat">
                <span className="victory-stat-label">Уровень</span>
                <span className="victory-stat-value">{stats.level}</span>
              </div>
            </div>
            <div className="menu-buttons">
              <button className="menu-btn btn-primary" onClick={restartLevel}>
                <RotateCcw size={22} />
                <span>ПОПРОБОВАТЬ СНОВА</span>
              </button>
              <button className="menu-btn btn-secondary" onClick={goToMenu}>
                <Home size={22} />
                <span>В МЕНЮ</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
