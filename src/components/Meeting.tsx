import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Megaphone, Ban, Check, User } from 'lucide-react';
import socket from '../socket';
import { GameRoom } from '../gameTypes';

interface MeetingProps {
  room: GameRoom;
  userId: string;
}

export default function Meeting({ room, userId }: MeetingProps) {
  const [votedFor, setVotedFor] = useState<string | 'skip' | null>(null);
  const [votes, setVotes] = useState<Record<string, string | 'skip'>>({});
  const players = Object.values(room.players);
  const me = room.players[userId];

  useEffect(() => {
    const handleVote = (voterId: string, targetId: string | 'skip') => {
      setVotes(prev => ({ ...prev, [voterId]: targetId }));
    };
    socket.on('voteCast', handleVote);
    return () => { socket.off('voteCast', handleVote); };
  }, []);

  const handleVoteClick = (targetId: string | 'skip') => {
    if (votedFor || !me?.isAlive) return;
    setVotedFor(targetId);
    socket.emit('castVote', targetId);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-[#05070a]/95 flex flex-col items-center justify-center p-4 backdrop-blur-2xl overflow-y-auto"
    >
      <div className="w-full max-w-5xl pt-24 pb-12">
        <div className="flex flex-col items-center mb-10">
          <div className="bg-red-600/20 text-red-500 border border-red-500/30 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-widest inline-block mb-4">CRITICAL ALERT</div>
          <div className="p-5 bg-red-600 rounded-2xl mb-4 shadow-[0_0_40px_rgba(220,38,38,0.3)] animate-pulse border-2 border-red-400/20">
            <Megaphone size={40} className="text-white" />
          </div>
          <h1 className="text-5xl font-black italic uppercase tracking-tighter text-white">Emergency Meeting</h1>
          <p className="text-slate-500 mt-2 font-mono uppercase text-xs tracking-widest">Identify the threat among us</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {players.map((p) => (
            <motion.div 
              key={p.id}
              onClick={() => p.isAlive && p.id !== userId && handleVoteClick(p.id)}
              className={`relative flex items-center gap-4 p-5 rounded-2xl border-2 transition-all group overflow-hidden ${
                !p.isAlive ? 'opacity-30 grayscale pointer-events-none border-transparent bg-slate-900/30' :
                votedFor === p.id ? 'border-cyan-500 bg-cyan-500/10' :
                'border-slate-800 bg-slate-900/40 hover:border-slate-600 cursor-pointer backdrop-blur-md'
              }`}
            >
              <div className="w-14 h-14 rounded-xl flex-shrink-0 shadow-lg" style={{ backgroundColor: p.color }}>
                 <div className="w-full h-full bg-black/10 flex items-center justify-center">
                    <div className="w-8 h-4 bg-white/20 rounded-full" />
                 </div>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-lg">{p.name}</span>
                    {p.id === userId && <span className="text-[8px] font-black tracking-widest text-cyan-400 uppercase bg-cyan-500/10 px-2 py-0.5 rounded">You</span>}
                </div>
                {votes[p.id] && (
                  <div className="flex items-center gap-1 text-lime-500 text-[10px] font-black uppercase mt-1 tracking-widest">
                    <Check size={12} /> Signal Lock
                  </div>
                )}
              </div>
              {!p.isAlive && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-full h-1 bg-red-600/50 rotate-[20deg]" />
                    <div className="w-full h-1 bg-red-600/50 -rotate-[20deg]" />
                </div>
              )}
              {p.isAlive && votedFor === null && me?.isAlive && p.id !== userId && (
                 <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-white text-black px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest">Lock Vote</div>
                 </div>
              )}
            </motion.div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center gap-6">
          <button 
            onClick={() => handleVoteClick('skip')}
            disabled={votedFor !== null || !me?.isAlive}
            className={`px-10 py-4 rounded-xl font-black uppercase tracking-widest text-xs flex items-center gap-3 transition-all ${
              votedFor === 'skip' ? 'bg-slate-700 border-2 border-slate-500 text-white' : 'bg-slate-800/80 border border-slate-700 hover:bg-slate-700 text-slate-400'
            } disabled:opacity-30`}
          >
            <Ban size={18} /> Skip Consensus
          </button>

          <div className="flex flex-col items-center gap-3">
             <div className="flex flex-wrap justify-center gap-2">
              {Object.keys(votes).map(voterId => (
                 <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    key={voterId} 
                    className="w-4 h-4 rounded-full border border-white/20 shadow-lg" 
                    style={{ backgroundColor: room.players[voterId]?.color }} 
                 />
              ))}
             </div>
             <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.25em]">{Object.keys(votes).length} OF {players.filter(p => p.isAlive).length} SIGNALS LOCKED</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
