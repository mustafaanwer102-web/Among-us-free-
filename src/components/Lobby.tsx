import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Play, Rocket } from 'lucide-react';

interface LobbyProps {
  onJoin: (name: string, roomId: string) => void;
}

export default function Lobby({ onJoin }: LobbyProps) {
  const [name, setName] = useState('');
  const [roomId, setRoomId] = useState('SPACE-1');

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-md bento-card p-8 shadow-2xl relative overflow-hidden flex flex-col items-center bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-900 to-slate-950"
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-lime-500" />
      
      <div className="flex flex-col items-center mb-10 gap-4">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center font-bold text-white shadow-[0_0_25px_rgba(37,99,235,0.4)]">
            <Rocket size={32} />
        </div>
        <div className="text-center">
            <h1 className="text-4xl font-black italic tracking-tighter mb-1 uppercase">Among Us</h1>
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-900/50 rounded-full border border-slate-700/50 text-[10px] font-bold uppercase tracking-widest text-slate-400">
               <div className="w-1.5 h-1.5 rounded-full bg-lime-500 animate-pulse"></div>
               النظام متصل
            </div>
        </div>
      </div>

      <div className="space-y-6 w-full">
        <div className="space-y-2 text-right">
          <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] pr-1">اسم اللاعب</label>
          <input 
            type="text" 
            placeholder="ادخل اسمك..." 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-6 py-4 bg-slate-950/50 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-700 font-bold text-right"
          />
        </div>

        <div className="space-y-2 text-right">
          <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] pr-1">رقم القطاع</label>
          <input 
            type="text" 
            placeholder="SPACE-1" 
            value={roomId}
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            className="w-full px-6 py-4 bg-slate-950/50 border border-slate-800 rounded-xl focus:outline-none focus:border-blue-500/50 transition-all uppercase font-mono tracking-widest text-right"
          />
        </div>

        <button 
          onClick={() => name && onJoin(name, roomId)}
          disabled={!name}
          className="w-full py-5 bg-white text-black hover:bg-blue-600 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed rounded-xl font-black text-lg transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-3 uppercase tracking-tighter"
        >
          <Play size={20} fill="currentColor" />
          ابدأ اللعب
        </button>
      </div>

      <div className="mt-8 pt-6 border-t border-slate-800/50 text-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">
        محرك الاستنتاج الاجتماعي | v2.0.4
      </div>
    </motion.div>
  );
}
