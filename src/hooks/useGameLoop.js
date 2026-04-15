import { useRef } from 'react';

const GRAVITY = 0.25;

export function useGameLoop({ failAudio, sliceAudio, setGameState, setScore, onSlice }) {
  const fruitsRef = useRef([]);
  const slashesRef = useRef([]);
  const spawnCountRef = useRef(0);

  const spawnFruit = (canvasWidth, canvasHeight, difficultyFactor = 0) => {
    spawnCountRef.current++;
    // Linear probability scaling for face (max 0.45)
    // Starts at 0.2, increases linearly.
    const faceProb = Math.min(0.2 + (difficultyFactor * 0.05), 0.45);
    const isFace = spawnCountRef.current > 4 && Math.random() < faceProb;
    
    const type = isFace ? 'face' : 'normal';
    const x = Math.random() * (canvasWidth - 100) + 50;
    const y = canvasHeight + 50;
    
    // Linear speed ramp (increases by 10% every difficulty factor unit / 20s)
    const speedMult = 1 + (difficultyFactor * 0.1);
    
    const targetPeakY = Math.random() * (canvasHeight * 0.4); 
    const dy = y - targetPeakY;
    const vy = -Math.sqrt(2 * GRAVITY * dy) * speedMult;
    
    const targetX = canvasWidth / 2 + (Math.random() - 0.5) * canvasWidth * 0.5;
    const timeToPeak = -vy / Math.abs(GRAVITY);
    const vx = ((targetX - x) / Math.abs(timeToPeak * 2)) * speedMult;

    const isMobile = window.innerWidth < 768;
    const fruitSize = isMobile ? 140 : 220;
    
    fruitsRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      type,
      x,
      y,
      vx,
      vy,
      width: fruitSize,
      height: fruitSize,
      radius: fruitSize / 2,
      sliced: false,
      slicedParts: [],
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.1,
    });
  };

  const distToSegmentSquared = (p, v, w) => {
    const l2 = (v.x - w.x) ** 2 + (v.y - w.y) ** 2;
    if (l2 === 0) return (p.x - v.x) ** 2 + (p.y - v.y) ** 2;
    let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return (p.x - (v.x + t * (w.x - v.x))) ** 2 + (p.y - (v.y + t * (w.y - v.y))) ** 2;
  };

  const checkCollisions = () => {
    if (slashesRef.current.length < 2) return;
    const l1 = slashesRef.current[slashesRef.current.length - 2];
    const l2 = slashesRef.current[slashesRef.current.length - 1];

    fruitsRef.current.forEach(fruit => {
      if (fruit.sliced) return;

      const p = { x: fruit.x, y: fruit.y };
      const distSq = distToSegmentSquared(p, l1, l2);

      if (distSq < fruit.radius ** 2) {
        fruit.sliced = true;
        if (onSlice) onSlice(fruit.x, fruit.y, fruit.type);
        
        if (fruit.type === 'face') {
          if (failAudio.current) failAudio.current.play();
          // Slow mo effect logic
          fruit.isCinematic = true;
          // Delay game over
          setTimeout(() => {
            setGameState('GAME_OVER');
          }, 1200);
        } else {
          if (sliceAudio.current) sliceAudio.current.play();
          setScore(s => s + 1);
        }

        // Shared slice part creation logic
        const velocityScale = fruit.type === 'face' ? 0.3 : 1.0;
        fruit.slicedParts = [
          { ax: fruit.x - 20, ay: fruit.y, vx: (fruit.vx - 3) * velocityScale, vy: fruit.vy * velocityScale, rot: fruit.rotation, rotSpeed: (fruit.rotationSpeed - 0.05) * velocityScale },
          { ax: fruit.x + 20, ay: fruit.y, vx: (fruit.vx + 3) * velocityScale, vy: fruit.vy * velocityScale, rot: fruit.rotation, rotSpeed: (fruit.rotationSpeed + 0.05) * velocityScale }
        ];
      }
    });
  };

  const updatePhysics = (canvas) => {
    // Check collisions first
    checkCollisions();

    // Update fruits
    for (let i = fruitsRef.current.length - 1; i >= 0; i--) {
      const f = fruitsRef.current[i];
      const localGravity = f.isCinematic ? 0.05 : GRAVITY;

      if (!f.sliced) {
        f.x += f.vx;
        f.y += f.vy;
        f.vy += localGravity;
        f.rotation += f.rotationSpeed;
      } else {
        if (f.slicedParts) {
          f.slicedParts.forEach(part => {
            const partGravity = f.isCinematic ? 0.05 : GRAVITY;
            part.ax += part.vx;
            part.ay += part.vy;
            part.vy += partGravity;
            part.rot += part.rotSpeed;
          });
          if (f.slicedParts[0] && f.slicedParts[0].ay > canvas.height + 100) {
            fruitsRef.current.splice(i, 1);
            continue;
          }
        }
      }
      if (!f.sliced && f.y > canvas.height + 100) {
        fruitsRef.current.splice(i, 1);
      }
    }
  };

  const resetSpawnCount = () => {
    spawnCountRef.current = 0;
  };

  return { fruitsRef, slashesRef, spawnFruit, updatePhysics, resetSpawnCount };
}
