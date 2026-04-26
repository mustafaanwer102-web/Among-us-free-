import React from 'react';
import { motion } from 'motion/react';
import { Trophy, RotateCcw, AlertTriangle } from 'lucide-react';
import { GameRoom } from '../gameTypes';

interface GameOverProps {
  room: GameRoom;
  userId: string;
  onRestart: () => void;
}

export default function GameOver({ room, userId, onRestart }: GameOverProps) {
  const isWinner = room.winner === room.players[userId]?.name;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-[#05070a] flex flex-col items-center justify-center p-8 text-center"
    >
      <header className="fixed top-0 left-0 w-full z-20 flex items-center justify-between p-6 pointer-events-none">
        <div className="flex items-center gap-4">
          <img src="https://firebasestorage.googleapis.com/v0/b/firejet-971c2.appspot.com/o/processed_f7926b48-e8cb-4dc0-8438-e6b78ae67fa9_Among%20Us.jpg?alt=media" alt="Among Us" className="w-10 h-10 rounded-lg shadow-[0_0_15px_rgba(220,38,38,0.5)] border border-red-500/30" />
          <h1 className="text-2xl font-black tracking-tighter uppercase italic">Among Us</h1>
        </div>
      </header>

      <motion.div 
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 10 }}
        className="mb-12"
      >
        <div className="bg-slate-900/50 text-slate-400 border border-slate-700/50 px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.3em] inline-block mb-4 backdrop-blur-md">
            انتهاء اللعبة
        </div>
        <div className={`text-8xl font-black italic tracking-tighter uppercase mb-2 ${isWinner ? 'text-cyan-400 shadow-[0_0_50px_rgba(34,211,238,0.2)]' : 'text-red-600 shadow-[0_0_50px_rgba(220,38,38,0.2)]'}`}>
          {isWinner ? "انتصار" : "هزيمة"}
        </div>
        <div className="text-sm font-black text-slate-500 uppercase tracking-[0.4em]">
            {room.winner === room.players[userId]?.name ? "أنت آخر الناجين في الساحة" : `الفائز هو: ${room.winner}`}
        </div>
      </motion.div>

      <div className="flex flex-col items-center gap-12 bento-card p-12 w-full max-w-4xl bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-slate-900/30 to-slate-950">
        <h3 className="text-xs font-black uppercase text-slate-500 tracking-widest bg-slate-950/50 px-4 py-1 rounded-full border border-slate-800">المشاركون في المهمة</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-12 gap-y-8 w-full">
            {Object.values(room.players).map(p => (
                <div key={p.id} className="flex flex-col items-center gap-3">
                     <div className="w-20 h-20 rounded-2xl relative shadow-2xl overflow-hidden" style={{ backgroundColor: p.color }}>
                        <div className="w-full h-full bg-black/10 flex items-center justify-center">
                            <div className="w-10 h-5 bg-white/20 rounded-full" />
                        </div>
                        {p.name === room.winner && (
                            <div className="absolute inset-0 bg-lime-600/20 flex items-center justify-center">
                                <Trophy size={24} className="text-lime-500 animate-bounce" />
                            </div>
                        )}
                     </div>
                     <div className="text-center group">
                         <span className={`font-black text-sm uppercase tracking-tight block ${p.name === room.winner ? 'text-lime-500' : 'text-slate-400'}`}>
                            {p.name}
                         </span>
                         <span className="text-[8px] text-slate-600 uppercase font-black tracking-[0.2em]">{p.isAlive ? "ناجي" : "تمت تصفيته"}</span>
                     </div>
                </div>
            ))}
        </div>

        <button 
          onClick={onRestart}
          className="px-12 py-5 bg-white text-black hover:bg-cyan-500 hover:text-white rounded-xl font-black text-lg transition-all active:scale-95 flex items-center gap-3 uppercase tracking-tighter"
        >
          <RotateCcw size={20} />
          إعادة الاتصال
        </button>
      </div>
    </motion.div>
  );
}
