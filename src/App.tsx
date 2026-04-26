import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Play, Skull, Info, MessageSquare, ShieldAlert, CheckCircle2, RotateCcw, Share, Bot, ChevronDown } from 'lucide-react';
import socket from './socket';
import { GameRoom, Player, PlayerRole } from './gameTypes';
import GameViewport from './components/GameViewport';
import Lobby from './components/Lobby';
import Meeting from './components/Meeting';
import GameOver from './components/GameOver';
import TaskOverlay from './components/TaskOverlay';

export default function App() {
  const [room, setRoom] = useState<GameRoom | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [inRoom, setInRoom] = useState(false);
  const [role, setRole] = useState<PlayerRole | null>(null);
  const [showTask, setShowTask] = useState(false);
  const [gameMessage, setGameMessage] = useState<{ text: string, color: string } | null>(null);

  useEffect(() => {
    socket.on('roomUpdated', (updatedRoom: GameRoom) => {
      setRoom(updatedRoom);
    });

    socket.on('meetingEnded', (ejectedId: string | null) => {
      if (room) {
        const ejectedPlayer = ejectedId ? room.players[ejectedId] : null;
        let text = "لم يتم استبعاد أحد (تعادل)";
        if (ejectedPlayer) {
          text = `تم استبعاد ${ejectedPlayer.name}... `;
          text += ejectedPlayer.role === 'impostor' ? 'كان هو المنتحل.' : 'لم يكن هو المنتحل.';
        }
        setGameMessage({ text, color: 'text-white' });
        setTimeout(() => setGameMessage(null), 4000);
      }
    });

    socket.on('gameStarted', (newRole: PlayerRole) => {
      setRole(newRole);
      setGameMessage({ 
        text: newRole === 'impostor' ? 'أنت المنتحل (Impostor)!' : 'أنت عضو طاقم (Crewmate)', 
        color: newRole === 'impostor' ? 'text-red-500' : 'text-blue-400' 
      });
      setTimeout(() => setGameMessage(null), 3000);
    });

    socket.on('meetingCalled', (reporterId) => {
      setGameMessage({ text: 'تم التبليغ عن جثة!', color: 'text-yellow-500' });
      setTimeout(() => setGameMessage(null), 2000);
    });

    return () => {
      socket.off('roomUpdated');
      socket.off('gameStarted');
      socket.off('meetingCalled');
    };
  }, []);

  const handleJoin = (name: string, roomId: string) => {
    setPlayerName(name);
    socket.emit('joinRoom', roomId, name);
    setInRoom(true);
  };

  const currentPlayer = room?.players[socket.id];

  if (!inRoom) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-4 font-sans arabic-font">
        <Lobby onJoin={handleJoin} />
      </div>
    );
  }

  if (!room) return null;

  return (
    <div className="min-h-screen bg-[#05070a] text-[#e2e8f0] relative overflow-hidden font-sans">
      <AnimatePresence>
        {gameMessage && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.5, y: -100 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: -100 }}
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            <div className="bento-card bg-slate-900 px-12 py-8 border-2 border-white/20 shadow-2xl">
              <h2 className={`text-6xl font-black uppercase tracking-tighter ${gameMessage.color}`}>
                {gameMessage.text}
              </h2>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="fixed top-0 left-0 w-full z-20 flex items-center justify-between p-6 pointer-events-none">
        <div className="flex items-center gap-4">
          <img src="https://firebasestorage.googleapis.com/v0/b/firejet-971c2.appspot.com/o/processed_f7926b48-e8cb-4dc0-8438-e6b78ae67fa9_Among%20Us.jpg?alt=media" alt="Among Us" className="w-10 h-10 rounded-lg shadow-[0_0_15px_rgba(220,38,38,0.5)] border border-red-500/30" />
          <h1 className="text-2xl font-black tracking-tighter uppercase italic">Among Us</h1>
        </div>
        <div className="flex gap-6 items-center bg-slate-900/50 px-6 py-2 rounded-full border border-slate-700/50 text-[10px] font-mono backdrop-blur-md">
          <span className="flex items-center gap-2 font-black uppercase"><div className="w-2 h-2 rounded-full bg-lime-500 animate-pulse"></div> النظام متصل</span>
          <span className="text-slate-500">|</span>
          <span className="font-black">مستوى الأكسجين: 98%</span>
          <span className="text-slate-500">|</span>
          <span className="text-red-500 font-bold font-black">التهديد: {role === 'impostor' ? 'حرج' : 'منخفض'}</span>
        </div>
      </header>

      {room.state === 'lobby' && <WaitingLobby room={room} userId={socket.id} />}
      
      {(room.state === 'playing' || room.state === 'meeting') && (
        <div className="relative w-full h-screen pt-20">
          <GameViewport 
            room={room} 
            userId={socket.id} 
            onTaskTrigger={() => setShowTask(true)} 
          />
          
          {/* UI Overlays */}
          <div className="absolute top-24 left-6 z-10 flex flex-col gap-2">
            <div className="bento-card bg-slate-900/40 p-4 border-slate-700/30">
              <h3 className="text-[10px] uppercase text-slate-500 font-black tracking-widest mb-2">SQUAD OBJECTIVES</h3>
              <div className="flex items-center gap-3">
                <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(currentPlayer?.completedTasks || 0) / (currentPlayer?.taskCount || 1) * 100}%` }}
                    className="h-full bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.5)]"
                  />
                </div>
                <span className="text-[10px] font-mono text-cyan-400 font-bold">{currentPlayer?.completedTasks}/{currentPlayer?.taskCount}</span>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 right-6 z-10 flex gap-4">
             {currentPlayer?.isAlive && room.state === 'playing' && (
               <>
                 {currentPlayer.role === 'crewmate' && (
                    <button 
                        onClick={() => setShowTask(true)}
                        className="w-20 h-20 bg-slate-800/80 backdrop-blur-md border border-slate-600 rounded-2xl shadow-xl flex items-center justify-center hover:bg-slate-700 transition-all active:scale-90 group"
                    >
                        <CheckCircle2 size={32} className="text-cyan-400" />
                        <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/80 px-2 py-1 rounded text-[10px] font-bold uppercase opacity-0 group-hover:opacity-100 transition-opacity">Task</span>
                    </button>
                 )}
                 {role === 'impostor' && (
                   <button 
                    onClick={() => {
                        const nearestVictim = Object.values(room.players).find(p => 
                            p.id !== socket.id && p.isAlive && p.role === 'crewmate' && 
                            Math.hypot(p.x - currentPlayer.x, p.y - currentPlayer.y) < 100
                        );
                        if (nearestVictim) socket.emit('kill', nearestVictim.id);
                    }}
                    className="w-20 h-20 bg-red-600 rounded-2xl shadow-[0_0_30px_rgba(220,38,38,0.3)] flex items-center justify-center hover:bg-red-500 transition-all active:scale-90 group border-2 border-red-400/20"
                   >
                     <Skull size={32} />
                     <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/80 px-2 py-1 rounded text-[10px] font-bold uppercase opacity-0 group-hover:opacity-100 transition-opacity">Eliminate</span>
                   </button>
                 )}
                 <button 
                    onClick={() => {
                        const deadPlayer = Object.values(room.players).find(p => 
                            !p.isAlive && Math.hypot(p.x - currentPlayer.x, p.y - currentPlayer.y) < 120
                        );
                        if (deadPlayer) socket.emit('reportBody', deadPlayer.id);
                        else {
                            const isAtStart = Math.hypot(currentPlayer.x - 1000, currentPlayer.y - 750) < 150;
                            if (isAtStart) socket.emit('callEmergency');
                        }
                    }}
                    className="w-20 h-20 bg-white text-black rounded-2xl shadow-xl flex items-center justify-center hover:bg-slate-200 transition-all active:scale-95 group border-2 border-slate-300"
                 >
                    <ShieldAlert size={32} />
                    <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/80 px-2 py-1 rounded text-[10px] font-bold uppercase opacity-0 group-hover:opacity-100 transition-opacity">Report</span>
                 </button>
               </>
             )}
          </div>
        </div>
      )}

      {room.state === 'meeting' && (
        <Meeting room={room} userId={socket.id} />
      )}

      {room.state === 'gameover' && (
        <GameOver room={room} userId={socket.id} onRestart={() => setInRoom(false)} />
      )}

      <AnimatePresence>
        {showTask && (
          <TaskOverlay 
            onClose={() => setShowTask(false)} 
            onComplete={() => {
              socket.emit('completeTask');
              setShowTask(false);
            }} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function WaitingLobby({ room, userId }: { room: GameRoom, userId: string }) {
  const me = room.players[userId];
  const players = Object.values(room.players);
  const [showBotMenu, setShowBotMenu] = useState(false);
  const [shareFeedback, setShareFeedback] = useState(false);

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setShareFeedback(true);
    setTimeout(() => setShareFeedback(false), 2000);
  };

  const addBot = (diff: 'easy' | 'normal' | 'hard') => {
    socket.emit('addBot', diff);
    setShowBotMenu(false);
  };

  return (
    <div className="min-h-screen bg-[#05070a] flex flex-col items-center justify-center p-8 pt-24">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl bento-card p-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-900 to-slate-950 flex flex-col gap-10"
      >
        <div className="flex justify-between items-end">
          <div>
            <div className="bg-blue-600/20 text-blue-400 border border-blue-500/30 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-widest inline-block mb-4">LOBBY TERMINAL</div>
            <h1 className="text-5xl font-black italic tracking-tighter uppercase">Squad Assembly</h1>
            <p className="text-slate-500 font-mono text-sm mt-1 flex items-center gap-2">
              SECTOR ID: <span className="text-cyan-400">{room.id}</span>
              <button 
                onClick={handleShare}
                className="ml-2 p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors group relative"
              >
                <Share size={14} className={shareFeedback ? 'text-lime-500' : 'text-slate-400'} />
                {shareFeedback && <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-[8px] bg-lime-500 text-black px-2 py-0.5 rounded font-black uppercase">Copied!</span>}
              </button>
            </p>
          </div>
          <div className="flex items-center gap-4 bg-slate-800/40 px-6 py-3 rounded-2xl border border-slate-700/50">
            <Users size={20} className="text-cyan-400" />
            <span className="font-black text-xl">{players.length}<span className="text-slate-600 mx-1">/</span>10</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {players.map((p) => (
            <motion.div 
                key={p.id}
                layout
                className={`flex flex-col items-center gap-4 p-6 rounded-2xl border transition-colors group ${p.isBot ? 'bg-slate-800/50 border-slate-600/50' : 'bg-slate-800/30 border-slate-700/30 hover:border-slate-500'}`}
            >
              <div className="w-16 h-16 rounded-2xl relative shadow-lg" style={{ backgroundColor: p.color }}>
                 <div className="w-full h-full bg-black/10 flex items-center justify-center">
                    <div className="w-8 h-4 bg-white/20 rounded-full" />
                 </div>
                 {p.isBot && <div className="absolute -top-1 -right-1 bg-cyan-500 p-1 rounded-full"><Bot size={10} className="text-black" /></div>}
              </div>
              <div className="text-center">
                <span className="font-bold text-sm block truncate w-32">{p.name}</span>
                {p.id === userId && <span className="text-[8px] font-black tracking-widest text-blue-400 uppercase">Your Signal</span>}
                {p.isBot && <span className="text-[8px] font-black tracking-widest text-slate-500 uppercase italic">AI: {p.botDifficulty}</span>}
              </div>
              {p.isReady ? (
                <div className="bg-lime-500/20 text-lime-400 px-2 py-1 rounded-[4px] text-[8px] font-black uppercase tracking-widest border border-lime-500/20">READY</div>
              ) : (
                <div className="bg-slate-800 text-slate-500 px-2 py-1 rounded-[4px] text-[8px] font-black uppercase tracking-widest border border-slate-700/50">PENDING</div>
              )}
            </motion.div>
          ))}
          
          {players.length < 10 && (
            <div className="relative group/bot">
                <button 
                  onClick={() => setShowBotMenu(!showBotMenu)}
                  className="w-full h-full min-h-[160px] flex flex-col items-center justify-center p-6 bg-slate-900/20 border border-slate-800/50 border-dashed rounded-2xl hover:bg-white/5 hover:border-slate-500 transition-all group"
                >
                   <div className="w-12 h-12 rounded-full border-2 border-slate-800 flex items-center justify-center group-hover:border-white transition-colors">
                      <Bot size={24} className="text-slate-700 group-hover:text-white transition-colors" />
                   </div>
                   <span className="text-[10px] uppercase font-black tracking-widest text-slate-700 group-hover:text-white mt-4">Add AI Bot</span>
                </button>
                <AnimatePresence>
                    {showBotMenu && (
                        <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.9 }}
                            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-40 bento-card p-2 z-30"
                        >
                            {(['easy', 'normal', 'hard'] as const).map(diff => (
                                <button 
                                    key={diff}
                                    onClick={() => addBot(diff)}
                                    className="w-full p-2 text-left text-[10px] font-black uppercase tracking-widest hover:bg-white/10 rounded-lg transition-colors flex items-center justify-between"
                                >
                                    {diff}
                                    <div className={`w-2 h-2 rounded-full ${diff === 'easy' ? 'bg-lime-500' : diff === 'hard' ? 'bg-red-500' : 'bg-blue-500'}`} />
                                </button>
                            ))}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-4">
          <button 
            onClick={() => socket.emit('setReady', !me?.isReady)}
            className={`w-full max-sm mb-4 py-5 rounded-2xl font-black text-xl transition-all active:scale-95 uppercase tracking-tighter shadow-2xl ${
              me?.isReady 
                ? 'bg-red-950/40 text-red-500 border border-red-500/30 hover:bg-red-900/40' 
                : 'bg-white text-black hover:bg-blue-600 hover:text-white'
            }`}
          >
            {me?.isReady ? 'Abort Readiness' : 'Initiate Ready'}
          </button>
          
          {players.length < 2 && (
            <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase tracking-widest">
               <Info size={12} /> Minimum 2 signals required for deployment
            </div>
          ) }
        </div>
      </motion.div>
    </div>
  );
}
