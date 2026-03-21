
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, RotateCcw, Trophy, Timer, Move, 
  Settings, Heart, HelpCircle, ChevronRight, X, Volume2, VolumeX,
  Share2, Moon, Sun, Info
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { shuffleGrid, isValidMove, isSolved } from './utils/puzzleUtils';

// Sound placeholders (can be replaced with actual URLs)
const SOUNDS = {
  slide: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
  win: 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3',
  lose: 'https://assets.mixkit.co/active_storage/sfx/2505/2505-preview.mp3',
  click: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'
};

const SlideQuest = () => {
  // --- State ---
  const [gameState, setGameState] = useState('menu'); // menu, playing, paused, levelComplete, gameOver, quiz, settings, howTo, scores
  const [level, setLevel] = useState(1);
  const [gridSize, setGridSize] = useState(3);
  const [grid, setGrid] = useState([]);
  const [moves, setMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [lives, setLives] = useState(3);
  const [isMuted, setIsMuted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [bestScores, setBestScores] = useState({}); // { level: { time, moves, stars } }
  
  const timerRef = useRef(null);
  const audioRefs = useRef({});

  // --- Initialize Sounds ---
  useEffect(() => {
    Object.keys(SOUNDS).forEach(key => {
      audioRefs.current[key] = new Audio(SOUNDS[key]);
    });
  }, []);

  const playSound = (key) => {
    if (!isMuted && audioRefs.current[key]) {
      audioRefs.current[key].currentTime = 0;
      audioRefs.current[key].play().catch(() => {});
    }
  };

  // --- Persistence ---
  useEffect(() => {
    const saved = localStorage.getItem('slideQuestData');
    if (saved) {
      const data = JSON.parse(saved);
      setLevel(data.level || 1);
      setBestScores(data.bestScores || {});
      setLives(data.lives ?? 3);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('slideQuestData', JSON.stringify({ level, bestScores, lives }));
  }, [level, bestScores, lives]);

  // --- Game Loop ---
  const startLevel = useCallback((lvl) => {
    let size = 3;
    if (lvl >= 2 && lvl <= 5) size = 4;
    else if (lvl >= 6) size = 5;
    
    setGridSize(size);
    // Difficulty moves scale with level
    const diff = 20 + lvl * 10;
    setGrid(shuffleGrid(size, diff));
    setMoves(0);
    setTime(0);
    setGameState('playing');
    
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTime(prev => prev + 1);
    }, 1000);
  }, []);

  const handleTileClick = (index) => {
    if (gameState !== 'playing') return;
    
    const blankIndex = grid.indexOf(0);
    if (isValidMove(index, blankIndex, gridSize)) {
      const newGrid = [...grid];
      [newGrid[index], newGrid[blankIndex]] = [newGrid[blankIndex], newGrid[index]];
      setGrid(newGrid);
      setMoves(prev => prev + 1);
      playSound('slide');

      if (isSolved(newGrid)) {
        handleWin();
      }
    }
  };

  const handleWin = () => {
    clearInterval(timerRef.current);
    playSound('win');
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#00f2ff', '#7000ff', '#ff00c8']
    });

    const stars = calculateStars(time);
    const score = calculateScore(time, moves);
    
    const newBestScores = { ...bestScores };
    if (!newBestScores[level] || time < newBestScores[level].time) {
      newBestScores[level] = { time, moves, stars, score };
    }
    setBestScores(newBestScores);
    
    setGameState('levelComplete');
  };

  const calculateStars = (t) => {
    if (t < 60) return 3;
    if (t < 120) return 2;
    return 1;
  };

  const calculateScore = (t, m) => {
    return Math.max(0, 10000 - (t * 10) - (m * 5));
  };

  const handleNextLevel = () => {
    const nextLvl = level + 1;
    setLevel(nextLvl);
    startLevel(nextLvl);
  };

  const handleRetry = () => {
    if (lives > 0) {
      setLives(prev => prev - 1);
      startLevel(level);
    } else {
      setGameState('gameOver');
    }
  };

  const handleQuizWin = () => {
    setLives(3);
    setGameState('playing');
    startLevel(level);
  };

  // --- Components ---

  const MainMenu = () => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="glass flex-col p-8 gap-6 w-80 text-center"
    >
      <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
        SLIDE QUEST
      </h1>
      <p className="text-text-muted">Space Adventure Puzzle</p>
      
      <div className="flex-col gap-4 mt-4">
        <button onClick={() => startLevel(level)} className="neon-btn w-full">
          <Play size={20} /> Play Level {level}
        </button>
        <button onClick={() => setGameState('scores')} className="neon-btn w-full">
          <Trophy size={20} /> High Scores
        </button>
        <button onClick={() => setGameState('howTo')} className="neon-btn w-full">
          <Info size={20} /> How to Play
        </button>
        <button onClick={() => setGameState('settings')} className="neon-btn w-full">
          <Settings size={20} /> Settings
        </button>
      </div>

      <div className="flex justify-center gap-4 mt-2">
        <div className="flex items-center gap-1 text-accent">
          <Heart size={16} fill="currentColor" /> {lives}
        </div>
        <div className="flex items-center gap-1 text-primary">
          <Trophy size={16} /> {Object.keys(bestScores).length}
        </div>
      </div>
    </motion.div>
  );

  const GameBoard = () => (
    <div className="flex-col gap-6 items-center w-full max-w-md px-4">
      <div className="flex justify-between w-full glass p-4 mb-2">
        <div className="flex items-center gap-2">
          <Timer size={20} className="text-primary" />
          <span className="font-mono text-xl">{time}s</span>
        </div>
        <div className="flex items-center gap-2">
          <Move size={20} className="text-accent" />
          <span className="font-mono text-xl">{moves}</span>
        </div>
        <div className="flex items-center gap-2">
          <Heart size={20} className="text-danger" fill={lives > 0 ? "currentColor" : "none"} />
          <span className="font-mono text-xl">{lives}</span>
        </div>
      </div>

      <div 
        className="grid bg-surface-hover p-2 rounded-xl border border-white/10"
        style={{ 
          gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
          gap: '8px',
          width: 'min(90vw, 400px)',
          height: 'min(90vw, 400px)'
        }}
      >
        {grid.map((tile, i) => (
          <motion.div
            key={tile || 'blank'}
            layout
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={tile !== 0 ? { scale: 1.05, filter: 'brightness(1.2)' } : {}}
            whileTap={tile !== 0 ? { scale: 0.95 } : {}}
            onClick={() => handleTileClick(i)}
            className={`
              flex-center text-2xl font-bold rounded-lg cursor-pointer
              ${tile === 0 ? 'bg-transparent' : 'glass'}
              ${tile !== 0 ? 'shadow-lg border-primary/30 text-primary' : ''}
            `}
            style={{ 
              aspectRatio: '1/1',
              boxShadow: tile !== 0 ? 'inset 0 0 15px rgba(0, 242, 255, 0.1), 0 0 10px rgba(0,0,0,0.5)' : 'none'
            }}
          >
            {tile !== 0 && tile}
          </motion.div>
        ))}
      </div>

      <div className="flex gap-4 mt-6">
        <button onClick={() => setGameState('paused')} className="neon-btn">
          <Pause size={20} /> Pause
        </button>
        <button onClick={() => startLevel(level)} className="neon-btn border-accent text-accent">
          <RotateCcw size={20} /> Reset
        </button>
      </div>
    </div>
  );

  const LevelComplete = () => (
    <motion.div 
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="glass p-8 text-center flex-col gap-4 w-80"
    >
      <Trophy size={64} className="text-warning mx-auto mb-2" />
      <h2 className="text-2xl font-bold text-success">Level Complete!</h2>
      
      <div className="flex-col gap-2 my-4">
        <p>Time: <span className="text-primary">{time}s</span></p>
        <p>Moves: <span className="text-accent">{moves}</span></p>
        <div className="flex justify-center gap-1 mt-2">
          {[1, 2, 3].map(i => (
            <motion.div
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.2 }}
            >
              <Trophy size={24} className={i <= calculateStars(time) ? "text-warning" : "text-white/10"} />
            </motion.div>
          ))}
        </div>
      </div>

      <button onClick={handleNextLevel} className="neon-btn w-full">
        Next Level <ChevronRight size={20} />
      </button>
    </motion.div>
  );

  const GameOver = () => (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="glass p-8 text-center flex-col gap-6 w-80"
    >
      <X size={64} className="text-danger mx-auto" />
      <h2 className="text-2xl font-bold text-danger">Game Over</h2>
      <p className="text-text-muted">You've run out of lives!</p>
      
      <div className="flex-col gap-3">
        {lives > 0 && (
          <button onClick={handleRetry} className="neon-btn w-full">
            <RotateCcw size={20} /> Retry Level ({lives} left)
          </button>
        )}
        <button onClick={() => setGameState('quiz')} className="neon-btn border-accent text-accent w-full">
          <HelpCircle size={20} /> Quiz for Extra Life
        </button>
        <button onClick={() => { setLevel(1); setLives(3); setGameState('menu'); }} className="neon-btn w-full">
          Restart Journey
        </button>
      </div>
    </motion.div>
  );

  const QuizScreen = () => {
    const questions = [
      { q: "What planet is known as the Red Planet?", a: "Mars", options: ["Venus", "Mars", "Jupiter"] },
      { q: "Which is the largest planet in our solar system?", a: "Jupiter", options: ["Earth", "Saturn", "Jupiter"] },
      { q: "How many moons does Earth have?", a: "1", options: ["1", "2", "3"] }
    ];
    const [qIdx, setQIdx] = useState(0);
    const [score, setScore] = useState(0);

    const handleAnswer = (opt) => {
      if (opt === questions[qIdx].a) {
        setScore(prev => prev + 1);
        playSound('click');
      }
      if (qIdx < questions.length - 1) {
        setQIdx(prev => prev + 1);
      } else {
        if (score + (opt === questions[qIdx].a ? 1 : 0) >= 2) {
          handleQuizWin();
        } else {
          setGameState('gameOver');
        }
      }
    };

    return (
      <div className="glass p-8 w-80 flex-col gap-6 text-center">
        <h2 className="text-xl font-bold text-primary">Cosmic Quiz</h2>
        <div className="text-lg mb-4">{questions[qIdx].q}</div>
        <div className="flex-col gap-3">
          {questions[qIdx].options.map(opt => (
            <button key={opt} onClick={() => handleAnswer(opt)} className="glass p-3 hover:bg-surface-hover text-left pl-6">
              {opt}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 w-full ${isDarkMode ? 'dark' : ''}`}>
      <div className="space-bg">
        <div className="stars"></div>
      </div>
      
      <AnimatePresence mode="wait">
        {gameState === 'menu' && <MainMenu key="menu" />}
        {gameState === 'playing' && <GameBoard key="playing" />}
        {gameState === 'levelComplete' && <LevelComplete key="complete" />}
        {gameState === 'gameOver' && <GameOver key="gameover" />}
        {gameState === 'quiz' && <QuizScreen key="quiz" />}
        {gameState === 'paused' && (
          <motion.div key="paused" className="glass p-8 w-80 text-center flex-col gap-6">
            <h2 className="text-2xl font-bold">Paused</h2>
            <button onClick={() => setGameState('playing')} className="neon-btn w-full"><Play size={20}/> Resume</button>
            <button onClick={() => setGameState('menu')} className="neon-btn border-accent text-accent w-full">Quit</button>
          </motion.div>
        )}
        {gameState === 'scores' && (
          <motion.div key="scores" className="glass p-8 w-80 flex-col gap-6">
            <h2 className="text-2xl font-bold text-center">Top Scores</h2>
            <div className="flex-col gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {Object.keys(bestScores).length > 0 ? (
                Object.entries(bestScores).sort((a, b) => b[0] - a[0]).map(([lvl, data]) => (
                  <div key={lvl} className="flex justify-between items-center glass p-3 text-sm">
                    <span className="text-primary font-bold">Lvl {lvl}</span>
                    <span>{data.time}s</span>
                    <div className="flex text-warning">
                      {[...Array(data.stars)].map((_, i) => <Trophy key={i} size={12} fill="currentColor"/>)}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-text-muted mt-4">No scores yet. Play now!</p>
              )}
            </div>
            <button onClick={() => setGameState('menu')} className="neon-btn w-full">Back</button>
          </motion.div>
        )}
        {gameState === 'settings' && (
          <motion.div key="settings" className="glass p-8 w-80 flex-col gap-6">
            <h2 className="text-2xl font-bold text-center">Settings</h2>
            <div className="flex-col gap-3">
              <button onClick={() => setIsMuted(!isMuted)} className="flex items-center justify-between glass p-4 w-full">
                Sound {isMuted ? <VolumeX size={20}/> : <Volume2 size={20}/>}
              </button>
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="flex items-center justify-between glass p-4 w-full">
                {isDarkMode ? 'Dark Mode' : 'Colorful Mode'} {isDarkMode ? <Moon size={20}/> : <Sun size={20}/>}
              </button>
            </div>
            <button onClick={() => setGameState('menu')} className="neon-btn w-full">Back</button>
          </motion.div>
        )}
        {gameState === 'howTo' && (
          <motion.div key="how" className="glass p-8 w-80 text-center flex-col gap-4">
            <h2 className="text-2xl font-bold">How to Play</h2>
            <p className="text-text-muted">Arrange numbers 1 to 15 in order. Tap a tile adjacent to the blank space to move it. Complete the cosmic puzzle to advance!</p>
            <button onClick={() => setGameState('menu')} className="neon-btn w-full">Got it!</button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Footer / Floating Actions */}
      <div className="fixed bottom-6 flex gap-4">
        <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-3 glass rounded-full text-primary">
          {isDarkMode ? <Sun size={20}/> : <Moon size={20}/>}
        </button>
        <button className="p-3 glass rounded-full text-accent">
          <Share2 size={20}/>
        </button>
      </div>
    </div>
  );
};

export default SlideQuest;
