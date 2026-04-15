import React, { useRef, useEffect, useState } from 'react';
import { Howl } from 'howler';
import { useImageLoader } from '../hooks/useImageLoader';
import { useGameLoop } from '../hooks/useGameLoop';
import StartScreen from './StartScreen';

const SPAWN_INTERVAL_MS = 1000;

export default function GameCanvas() {
  const canvasRef = useRef(null);
  
  const [gameState, setGameState] = useState('START'); // 'START', 'PLAYING', 'GAME_OVER'
  const [score, setScore] = useState(0);
  const particlesRef = useRef([]);

  const imagesToLoad = ['/assets/images/banana.png', '/assets/images/banana_face.png', '/assets/images/background.png'];
  const { loaded, getImage } = useImageLoader(imagesToLoad);

  // Audio setup
  const sliceAudio = useRef(null);
  const failAudio = useRef(null);

  useEffect(() => {
    sliceAudio.current = new Howl({ src: ['/assets/audio/slice.mp3'] });
    failAudio.current = new Howl({ src: ['/assets/audio/hashir_audio.mp3'] });
  }, []);

  const handleSlice = (x, y, type) => {
    // Add hit flash
    particlesRef.current.push({
      type: 'flash',
      x, y,
      life: 1.0,
      scale: 0.1,
      color: type === 'face' ? '#FF0000' : '#FFFFFF'
    });

    // Add spark particles
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        type: 'spark',
        x, y,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15,
        life: 1.0,
        size: Math.random() * 4 + 2,
        color: type === 'face' ? '#FF5555' : '#5F33E1'
      });
    }
  };

  const { fruitsRef, slashesRef, spawnFruit, updatePhysics, resetSpawnCount } = useGameLoop({
    failAudio,
    sliceAudio,
    setGameState,
    setScore,
    onSlice: handleSlice
  });

  const isMouseDownRef = useRef(false);
  const mousePosRef = useRef({ x: 0, y: 0 });
  const framesRef = useRef(0);
  const lastSpawnTimeRef = useRef(0);
  const gameStartTimeRef = useRef(0);
  const animationFrameId = useRef(null);

  const startGame = () => {
    const now = performance.now();
    setGameState('PLAYING');
    setScore(0);
    resetSpawnCount();
    fruitsRef.current = [];
    slashesRef.current = [];
    particlesRef.current = [];
    framesRef.current = 0;
    lastSpawnTimeRef.current = now;
    gameStartTimeRef.current = now;
  };

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const loop = (time) => {
      // Continuous difficulty ramping every 20 seconds
      const elapsed = time - gameStartTimeRef.current;
      const difficultyFactor = elapsed / 20000; 
      
      const currentSpawnInterval = Math.max(1000 - (difficultyFactor * 50), 400);

      // Draw background
      const bgImg = getImage('/assets/images/background.png');
      if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      // Update and Draw particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life -= 0.05;
        if (p.life <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        if (p.type === 'flash') {
          ctx.save();
          p.scale += 0.1;
          ctx.beginPath();
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.arc(p.x, p.y, 100 * p.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          p.x += p.vx;
          p.y += p.vy;
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
          ctx.restore();
        }
      }

      if (time - lastSpawnTimeRef.current > currentSpawnInterval) {
        spawnFruit(canvas.width, canvas.height, difficultyFactor);
        lastSpawnTimeRef.current = time;
      }

      if (isMouseDownRef.current) {
        slashesRef.current.push({ x: mousePosRef.current.x, y: mousePosRef.current.y, time });
      }
      
      slashesRef.current = slashesRef.current.filter(p => time - p.time < 150);

      // Draw energy slashes
      if (slashesRef.current.length > 1) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#5F33E1';
        
        // Draw multiple layers for glow
        const layers = [
          { width: 12, color: 'rgba(95, 51, 225, 0.2)' },
          { width: 6, color: 'rgba(95, 51, 225, 0.6)' },
          { width: 3, color: '#FFFFFF' }
        ];

        layers.forEach(layer => {
          ctx.beginPath();
          ctx.strokeStyle = layer.color;
          ctx.lineWidth = layer.width;
          
          for (let i = 0; i < slashesRef.current.length; i++) {
            const p = slashesRef.current[i];
            // Taper the width based on position in trail
            const taperScale = i / slashesRef.current.length;
            ctx.lineWidth = layer.width * taperScale;

            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
            
            // Re-apply lineWidth for each segment to get tapering
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
          }
        });
        ctx.restore();
      }

      updatePhysics(canvas);

      // Draw fruits
      for (let i = 0; i < fruitsRef.current.length; i++) {
        const f = fruitsRef.current[i];
        
        if (!f.sliced) {
          const imgPath = f.type === 'normal' ? '/assets/images/banana.png' : '/assets/images/banana_face.png';
          const img = getImage(imgPath);
          if (img) {
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rotation);
            
            // Maintain aspect ratio: calculate height based on width OR width based on height
            // Let's use f.height as the fixed scale and adjust width
            const aspectRatio = img.width / img.height;
            const drawHeight = f.height;
            const drawWidth = f.height * aspectRatio;

            ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
            ctx.restore();
          }
        } else {
          if (f.slicedParts) {
            const imgPath = f.type === 'normal' ? '/assets/images/banana.png' : '/assets/images/banana_face.png';
            const img = getImage(imgPath);
            
            const zoomScale = f.isCinematic ? 1.5 : 1.0;
            const aspectRatio = img.width / img.height;
            const drawHeight = f.height * zoomScale;
            const drawWidth = drawHeight * aspectRatio;

            f.slicedParts.forEach((part, index) => {
              if (img) {
                ctx.save();
                ctx.translate(part.ax, part.ay);
                ctx.rotate(part.rot);
                
                const sWidth = img.width / 2;
                const sHeight = img.height;
                const sx = index === 0 ? 0 : sWidth;
                const sy = 0;
                
                const halfDrawWidth = drawWidth / 2;
                const dx = index === 0 ? -halfDrawWidth : 0;
                const dy = -drawHeight / 2;

                ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, halfDrawWidth, drawHeight);
                ctx.restore();
              }
            });
          }
        }
      }

      animationFrameId.current = requestAnimationFrame(loop);
    };

    animationFrameId.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrameId.current);
    };
  }, [gameState, getImage, spawnFruit, updatePhysics, fruitsRef, slashesRef]);

  const handlePointerDown = (e) => {
    isMouseDownRef.current = true;
    updateMousePos(e);
    slashesRef.current = [];
  };

  const handlePointerMove = (e) => {
    updateMousePos(e);
  };

  const handlePointerUp = () => {
    isMouseDownRef.current = false;
  };

  const updateMousePos = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    mousePosRef.current = {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const containerRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = rect.width;
        canvasRef.current.height = rect.height;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [gameState]); // Re-run when switching to playing to ensure correct size

  if (!loaded) return <div className="flex h-screen w-screen items-center justify-center text-xl text-accent font-bold">Loading assets...</div>;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gaming-gradient flex flex-col items-center justify-center select-none">
      
      {gameState === 'START' ? (
         <StartScreen onStart={startGame} />
      ) : (
        <div className="flex flex-col items-center justify-center w-full h-full animate-in fade-in duration-1000">
           {/* The Monitor Frame */}
           <div className="monitor-frame flex items-center justify-center" ref={containerRef}>
              <canvas
                ref={canvasRef}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
                className="block touch-none cursor-crosshair w-full h-full"
              />
              
              {gameState === 'PLAYING' && (
                <>
                  <button 
                    onClick={() => setGameState('START')}
                    className="absolute top-6 left-6 z-20 p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-full text-white/60 hover:text-white hover:bg-white/20 transition-all shadow-xl"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>

                  <div className="absolute top-6 right-6 z-10 pointer-events-none text-right flex flex-col items-end">
                    <div className="bg-white/10 backdrop-blur-sm border border-white/20 px-4 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl shadow-2xl">
                      <div className="text-[8px] sm:text-[10px] font-black tracking-[0.2em] text-white/40 uppercase mb-1">Current Score</div>
                      <div className="text-3xl sm:text-5xl font-black text-white drop-shadow-[0_0_15px_rgba(236,72,153,0.6)] font-inter">{score}</div>
                    </div>
                  </div>
                </>
              )}

              {gameState === 'GAME_OVER' && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center backdrop-blur-sm z-50 text-center">
                  <div className="bg-white/10 glass-card p-12 border border-white/20 shadow-2xl scale-75 md:scale-100 transition-transform">
                    <h1 className="text-7xl font-black text-white mb-2 drop-shadow-[0_0_30px_rgba(236,72,153,0.5)]">GAME OVER</h1>
                    <p className="text-xl text-white/50 mb-8 font-medium">You sliced the forbidden banana!</p>
                    <div className="mb-10">
                      <span className="text-lg text-white/30 block uppercase tracking-widest font-bold mb-1">Final Score</span>
                      <span className="text-6xl font-black text-pink-500">{score}</span>
                    </div>
                    <div className="flex gap-4 justify-center items-center">
                      <button 
                        onClick={() => setGameState('START')}
                        className="p-4 bg-white/10 text-white rounded-full border border-white/20 hover:bg-white/20 hover:-translate-y-1 transition-all duration-300 shadow-lg"
                        title="Go Home"
                      >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
                      </button>
                      <button 
                        onClick={startGame}
                        className="px-10 py-4 bg-pink-500 text-white font-bold rounded-full text-lg shadow-[0_0_20px_rgba(236,72,153,0.4)] hover:shadow-pink-500/60 hover:-translate-y-1 transition-all duration-300 uppercase tracking-widest"
                      >
                        Play Again
                      </button>
                    </div>
                  </div>
                </div>
              )}
           </div>
           {/* Monitor Stand */}
           <div className="monitor-stand"></div>
           <div className="monitor-base"></div>
        </div>
      )}
    </div>
  );
}
