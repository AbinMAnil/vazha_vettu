import React, { useState } from 'react';

export default function StartScreen({ onStart }) {
  const [clickCount, setClickCount] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [isTeleporting, setIsTeleporting] = useState(false);

  const handleCardClick = (e) => {
    e.stopPropagation();
    
    if (clickCount < 2) {
      setIsTeleporting(true);
      
      // Move to a random position within a safe range
      const newX = (Math.random() - 0.5) * 400;
      const newY = (Math.random() - 0.5) * 200;
      
      setTimeout(() => {
        setPos({ x: newX, y: newY });
        setClickCount(prev => prev + 1);
        setIsTeleporting(false);
      }, 50);
    } else {
      onStart();
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col z-20 bg-[#0F0221]/80 backdrop-blur-sm overflow-hidden text-white font-inter">
      {/* Navbar */}
      <nav className="flex justify-between items-center px-6 sm:px-12 py-4 sm:py-10 z-20 w-full font-inter">
        <div className="flex items-center">
          <div className="w-20 h-20 flex items-center justify-center">
             <img src="/assets/images/logo.png" alt="Logo" className="w-full h-full object-contain filter drop-shadow-[0_0_10px_rgba(236,72,153,0.5)]" />
          </div>
          <span className="text-xl sm:text-2xl font-black tracking-tight tracking-wider uppercase">Vazah Vettu</span>
        </div>
      </nav>

      <div className="flex-1 flex flex-col items-center justify-center relative px-6 -mt-16 sm:mt-0">
        {/* Hero Content */}
        <div className="text-center mb-6 sm:mb-12 animate-in slide-in-from-bottom duration-700">
          <a 
            href="https://www.instagram.com/metex_labs?igsh=Z2JuaHQ3OWVweW9i"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center bg-pink-500/10 border border-pink-500/20 rounded-full px-4 py-1 gap-2 mb-4 sm:mb-6 hover:bg-pink-500/20 transition-all cursor-pointer group"
          >
            <span className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></span>
            <span className="text-[10px] font-bold text-white/80 uppercase tracking-widest leading-none group-hover:text-pink-500 transition-colors">made by @metex_labs</span>
          </a>
          
          <h1 className="text-4xl sm:text-7xl font-black hero-text-glow leading-[1.1] tracking-tight mb-4">
            Fun Games<br /> for Vazhahs
          </h1>
          
          <p className="text-white/50 text-sm font-medium">
            {clickCount < 3 ? "Don't try to cut the Actor Hashir banana , or else you will get cut" : "Loading..."}
          </p>
        </div>

        {/* The Single Floating/Dodging Card */}
        <div 
          className="relative transition-all duration-300 ease-out"
          style={{ 
            transform: `translate(${pos.x}px, ${pos.y}px)`,
            opacity: isTeleporting ? 0 : 1
          }}
        >
          <div 
            onClick={handleCardClick}
            className="w-72 h-96 glass-card p-8 flex flex-col justify-end group cursor-pointer border-2 border-pink-500/30 hover:border-pink-500 shadow-[0_40px_80px_rgba(0,0,0,0.5)] animate-levitate transition-all duration-300 relative overflow-visible"
          >
            {/* Character Sprite */}
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-80 transition-transform duration-500">
              <img src="/assets/images/banana_face.png" alt="Hashiree" className="w-full h-full object-contain filter drop-shadow-[0_30px_30px_rgba(0,0,0,0.8)]" />
            </div>

            {/* Click Indicator */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-50">
              <div className="bg-pink-500 text-white text-[10px] font-black px-4 py-2 rounded-full shadow-[0_0_20px_rgba(236,72,153,0.8)] animate-pop whitespace-nowrap uppercase tracking-widest">
                {clickCount === 0 ? "Catch Me" : clickCount === 1 ? "Too Slow!" : "One More!"}
              </div>
            </div>

            <div className="space-y-4 text-center">
               <div className="space-y-1">
                  <h3 className="text-3xl font-black tracking-tight text-pink-500 uppercase">HASHIREE</h3>
                  <p className="text-white/40 text-xs font-bold uppercase tracking-widest">The Ultimate Boss</p>
               </div>
               <div className="w-full h-[1px] bg-white/10"></div>
               <p className="text-[10px] text-white/60 leading-relaxed font-medium">
                 {clickCount < 2 ? "You think you can cut me? I'm the fastest new hero in the town." : "Okay, fine. You caught me. Let's play!"}
               </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Footer Profile Section - Corner Docked Positioning */}
      <div className="fixed bottom-12 sm:bottom-16 right-6 sm:right-12 z-[100]">
        <a 
          href="https://www.instagram.com/ABINMANIL_/" 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-2 sm:gap-3 bg-[#1A0A2E]/90 backdrop-blur-md border border-white/20 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full hover:border-pink-500/50 transition-all group shadow-[0_10px_30px_rgba(0,0,0,0.8)] active:scale-95"
        >
          <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full overflow-hidden border-2 border-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.3)] group-hover:scale-110 transition-transform">
            <img src="/assets/images/me.png" alt="ABINMANIL_" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs sm:text-sm font-bold tracking-tight text-white/90">@ABINMANIL_</span>
          </div>
          <svg className="hidden sm:block text-white/40 group-hover:text-pink-500 transition-colors" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
        </a>
      </div>
    </div>
  );
}
