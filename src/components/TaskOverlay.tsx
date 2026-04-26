import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Power, X, CheckCircle2 } from 'lucide-react';

interface TaskOverlayProps {
  onClose: () => void;
  onComplete: () => void;
}

export default function TaskOverlay({ onClose, onComplete }: TaskOverlayProps) {
  const [progress, setProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);

  useEffect(() => {
    let interval: any;
    if (isHolding && progress < 100) {
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(onComplete, 500);
            return 100;
          }
          return prev + 2;
        });
      }, 30);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isHolding, progress, onComplete]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="w-full max-w-md bento-card p-10 shadow-2xl relative overflow-hidden bg-slate-900"
      >
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
          <X size={24} />
        </button>

        <div className="mb-10">
            <div className="bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-widest inline-block mb-2">MAINTENANCE.EXE</div>
            <h2 className="text-3xl font-black italic uppercase tracking-tighter">Engine Calibration</h2>
            <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-1">Hold trigger to initialize reactor</p>
        </div>

        <div className="flex flex-col items-center gap-12">
          <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90">
                <circle 
                    cx="96" cy="96" r="84" 
                    fill="none" stroke="currentColor" strokeWidth="8" 
                    className="text-slate-800"
                />
                <motion.circle 
                    cx="96" cy="96" r="84" 
                    fill="none" stroke="currentColor" strokeWidth="8" 
                    strokeDasharray="527"
                    initial={{ strokeDashoffset: 527 }}
                    animate={{ strokeDashoffset: 527 - (527 * progress / 100) }}
                    className="text-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.5)]"
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <button 
                  onMouseDown={() => setIsHolding(true)}
                  onMouseUp={() => setIsHolding(false)}
                  onMouseLeave={() => setIsHolding(false)}
                  onTouchStart={() => setIsHolding(true)}
                  onTouchEnd={() => setIsHolding(false)}
                  className={`p-10 rounded-3xl transition-all active:scale-90 border-2 ${
                    progress >= 100 
                      ? 'bg-lime-500 border-lime-400 text-black shadow-[0_0_30px_rgba(132,204,22,0.3)]' 
                      : isHolding 
                        ? 'bg-cyan-500 border-cyan-400 text-black shadow-[0_0_40px_rgba(34,211,238,0.4)]' 
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {progress >= 100 ? <CheckCircle2 size={40} /> : <Power size={40} />}
                </button>
            </div>
          </div>

          <div className="w-full space-y-3">
             <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 italic">
                <span>Engage Sequence...</span>
                <span className="text-cyan-400">{Math.floor(progress)}%</span>
             </div>
             <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full"
                />
             </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
