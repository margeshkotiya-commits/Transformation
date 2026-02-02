
import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface IntroScreenProps {
  onStart: () => void;
}

const IntroScreen: React.FC<IntroScreenProps> = ({ onStart }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-[#002B5B] flex flex-col items-center justify-center overflow-hidden font-sans">
      
      {/* Subtle Geometric Background */}
      <div 
        className="absolute inset-0 opacity-[0.05] pointer-events-none"
        style={{
           backgroundImage: 'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
           backgroundSize: '50px 50px'
        }}
      />
      
      <div className={`relative z-10 flex flex-col items-center text-center max-w-3xl px-6 transition-all duration-1000 ease-out transform ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        
        {/* Logo Container */}
        <div className="mb-10 bg-white/10 p-6 rounded-3xl backdrop-blur-md border border-white/10 shadow-2xl">
            <img 
                src="https://i.postimg.cc/vmPQhdZC/SEZ_1_(1).png" 
                alt="Shreeji Education Zone" 
                className="h-28 w-auto object-contain drop-shadow-md" 
            />
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-4 tracking-tight leading-tight drop-shadow-lg">
          Learn Transformations <span className="text-[#FFD700]">Visually</span>
        </h1>

        {/* Subtitle */}
        <h2 className="text-xl md:text-2xl text-[#FFD700] font-medium mb-8 opacity-90">
          Explore Geometry through Interactive Simulation
        </h2>

        {/* Description */}
        <p className="text-white/80 text-lg mb-12 max-w-xl leading-relaxed font-light">
          Drag, rotate, reflect, and understand transformations before playing challenges.
        </p>

        {/* Start Button */}
        <button 
          onClick={onStart}
          className="group relative px-10 py-5 bg-[#FFD700] hover:bg-[#FFE033] text-[#002B5B] font-bold text-xl rounded-2xl shadow-[0_0_30px_rgba(255,215,0,0.2)] hover:shadow-[0_0_50px_rgba(255,215,0,0.4)] transition-all duration-300 transform hover:-translate-y-1 hover:scale-105 active:scale-95 flex items-center gap-3"
        >
          <span>Start Simulation</span>
          <ArrowRight className="w-6 h-6 transition-transform group-hover:translate-x-1" />
        </button>

        {/* Footer Text */}
        <p className="mt-10 text-white/30 text-sm font-semibold tracking-widest uppercase">
          Game Mode unlocks after practice
        </p>

      </div>
    </div>
  );
};

export default IntroScreen;
