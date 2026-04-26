import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GameRoom, Player, PlayerRole, GameState, Point } from "./src/gameTypes";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const COLORS = ["#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#FF00FF", "#00FFFF", "#FFA500", "#800080", "#008000", "#A52A2A"];

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const rooms: Record<string, GameRoom> = {};
  const votes: Record<string, Record<string, string | "skip">> = {}; // roomId -> { voterId: targetId }
  const botIntervals: Record<string, NodeJS.Timeout> = {};

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("joinRoom", (roomId: string, name: string) => {
      if (!rooms[roomId]) {
        rooms[roomId] = {
          id: roomId,
          players: {},
          state: "lobby",
        };
        votes[roomId] = {};
      }
// ... (rest remains or I'll just replace the relevant part)

      const room = rooms[roomId];
      
      if (room.state !== "lobby" && !room.players[socket.id]) {
        return; // Can't join mid-game if not already in
      }

      const colorIndex = Object.keys(room.players).length % COLORS.length;
      
      room.players[socket.id] = {
        id: socket.id,
        name: name || `لاعب ${socket.id.slice(0, 4)}`,
        x: 400,
        y: 300,
        isAlive: true,
        color: COLORS[colorIndex],
        isReady: false,
        currentRoomId: roomId,
        taskCount: 5,
        completedTasks: 0,
      };

      socket.join(roomId);
      io.to(roomId).emit("roomUpdated", room);
    });

    socket.on("addBot", (difficulty: 'easy' | 'normal' | 'hard') => {
      const socketPlayer = findPlayer(socket.id);
      if (!socketPlayer || !socketPlayer.currentRoomId) return;
      
      const roomId = socketPlayer.currentRoomId;
      const room = rooms[roomId];
      if (room.state !== "lobby") return;

      const botId = `bot-${Math.random().toString(36).substr(2, 9)}`;
      const colorIndex = Object.keys(room.players).length % COLORS.length;
      
      room.players[botId] = {
        id: botId,
        name: `بوت ${difficulty === 'easy' ? 'سهل' : difficulty === 'hard' ? 'صعب' : 'متوسط'}`,
        x: 400 + (Math.random() * 100),
        y: 300 + (Math.random() * 100),
        isAlive: true,
        color: COLORS[colorIndex],
        isReady: true,
        currentRoomId: roomId,
        taskCount: 5,
        completedTasks: 0,
        isBot: true,
        botDifficulty: difficulty
      };

      io.to(roomId).emit("roomUpdated", room);
    });

    socket.on("setReady", (ready: boolean) => {
      const player = findPlayer(socket.id);
      if (player && player.currentRoomId) {
        player.isReady = ready;
        const room = rooms[player.currentRoomId];
        
        io.to(room.id).emit("roomUpdated", room);

        // Check if all ready to start
        const playersArr = Object.values(room.players);
        if (playersArr.length >= 2 && playersArr.every(p => p.isReady)) {
          startGame(room);
        }
      }
    });

    socket.on("move", (x: number, y: number) => {
      const player = findPlayer(socket.id);
      if (player && player.isAlive && player.currentRoomId) {
        player.x = x;
        player.y = y;
        socket.to(player.currentRoomId).emit("playerMoved", socket.id, x, y);
      }
    });

    socket.on("kill", (victimId: string) => {
      const killer = findPlayer(socket.id);
      const victim = findPlayer(victimId);
      if (killer && victim && killer.role === "impostor" && victim.isAlive) {
        victim.isAlive = false;
        const room = rooms[killer.currentRoomId!];
        io.to(room.id).emit("playerKilled", victimId);
        io.to(room.id).emit("roomUpdated", room);
        checkWinCondition(room);
      }
    });

    socket.on("reportBody", (deadPlayerId: string) => {
      const player = findPlayer(socket.id);
      if (player && player.currentRoomId) {
        const room = rooms[player.currentRoomId];
        room.state = "meeting";
        room.meetingPlayerId = socket.id;
        votes[room.id] = {}; // Reset votes for new meeting
        io.to(room.id).emit("meetingCalled", socket.id, deadPlayerId);
        io.to(room.id).emit("roomUpdated", room);
      }
    });

    socket.on("callEmergency", () => {
        const player = findPlayer(socket.id);
        if (player && player.currentRoomId && player.isAlive) {
            const room = rooms[player.currentRoomId];
            if (room.state === 'playing') {
                room.state = "meeting";
                room.meetingPlayerId = socket.id;
                votes[room.id] = {};
                io.to(room.id).emit("meetingCalled", socket.id);
                io.to(room.id).emit("roomUpdated", room);
            }
        }
    });

    socket.on("castVote", (targetId: string | "skip") => {
        const player = findPlayer(socket.id);
        if (player && player.currentRoomId) {
            const room = rooms[player.currentRoomId];
            if (room.state === 'meeting') {
                votes[room.id][socket.id] = targetId;
                io.to(room.id).emit("voteCast", socket.id, targetId);

                // Check if all alive players voted
                const alivePlayers = Object.values(room.players).filter(p => p.isAlive);
                const currentVotes = Object.keys(votes[room.id]);
                
                if (currentVotes.length >= alivePlayers.length) {
                    processVotes(room);
                }
            }
        }
    });

    function processVotes(room: GameRoom) {
        const voteCounts: Record<string, number> = {};
        let skipCount = 0;

        Object.values(votes[room.id]).forEach(target => {
            if (target === 'skip') skipCount++;
            else voteCounts[target] = (voteCounts[target] || 0) + 1;
        });

        let mostVotedId: string | null = null;
        let maxVotes = skipCount;
        let tie = false;

        Object.entries(voteCounts).forEach(([id, count]) => {
            if (count > maxVotes) {
                maxVotes = count;
                mostVotedId = id;
                tie = false;
            } else if (count === maxVotes) {
                tie = true;
            }
        });

        let ejectedId: string | null = null;
        if (!tie && mostVotedId) {
            ejectedId = mostVotedId;
            const ejectedPlayer = room.players[ejectedId];
            if (ejectedPlayer) ejectedPlayer.isAlive = false;
        }

        io.to(room.id).emit("meetingEnded", ejectedId);
        
        setTimeout(() => {
            room.state = 'playing';
            room.meetingPlayerId = undefined;
            votes[room.id] = {};
            io.to(room.id).emit("roomUpdated", room);
            checkWinCondition(room);
        }, 5000);
    }

    socket.on("completeTask", () => {
        const player = findPlayer(socket.id);
        if (player && player.currentRoomId) {
            player.completedTasks++;
            const room = rooms[player.currentRoomId];
            io.to(room.id).emit("roomUpdated", room);
            checkWinCondition(room);
        }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      for (const roomId in rooms) {
        if (rooms[roomId].players[socket.id]) {
          delete rooms[roomId].players[socket.id];
          if (Object.keys(rooms[roomId].players).length === 0) {
            delete rooms[roomId];
          } else {
            io.to(roomId).emit("roomUpdated", rooms[roomId]);
          }
        }
      }
    });
  });

  function findPlayer(id: string): Player | undefined {
    for (const roomId in rooms) {
      if (rooms[roomId].players[id]) {
        return rooms[roomId].players[id];
      }
    }
    return undefined;
  }

  function startGame(room: GameRoom) {
    room.state = "playing";
    const players = Object.values(room.players);
    const impostorIndex = Math.floor(Math.random() * players.length);
    
    players.forEach((p, i) => {
      p.role = i === impostorIndex ? "impostor" : "crewmate";
      p.isAlive = true;
      p.completedTasks = 0;
      if (!p.isBot) {
        io.to(p.id).emit("gameStarted", p.role);
      }
    });

    startBotLogic(room);
    io.to(room.id).emit("roomUpdated", room);
  }

  function startBotLogic(room: GameRoom) {
    if (botIntervals[room.id]) clearInterval(botIntervals[room.id]);
    
    botIntervals[room.id] = setInterval(() => {
      if (room.state === 'meeting') {
        // Bots vote if they haven't yet
        const bots = Object.values(room.players).filter(p => p.isBot && p.isAlive && !votes[room.id][p.id]);
        bots.forEach(bot => {
            // Wait a random time to vote
            if (Math.random() < 0.1) {
                const aliveOthers = Object.values(room.players).filter(p => p.id !== bot.id && p.isAlive);
                const targets = [...aliveOthers.map(p => p.id), 'skip'];
                const target = targets[Math.floor(Math.random() * targets.length)];
                
                votes[room.id][bot.id] = target;
                io.to(room.id).emit("voteCast", bot.id, target);

                const alivePlayers = Object.values(room.players).filter(p => p.isAlive);
                if (Object.keys(votes[room.id]).length >= alivePlayers.length) {
                    processVotes(room);
                }
            }
        });
        return;
      }

      if (room.state !== 'playing') return;
      
      const players = Object.values(room.players);
      const bots = players.filter(p => p.isBot && p.isAlive);
      
      bots.forEach(bot => {
        if (bot.role === 'impostor') {
          const crew = players.filter(p => p.role === 'crewmate' && p.isAlive);
          if (crew.length > 0) {
            const nearest = crew.reduce((prev, curr) => 
               Math.hypot(curr.x - bot.x, curr.y - bot.y) < Math.hypot(prev.x - bot.x, prev.y - bot.y) ? curr : prev
            );
            
            const dist = Math.hypot(nearest.x - bot.x, nearest.y - bot.y);
            const speed = bot.botDifficulty === 'hard' ? 12 : bot.botDifficulty === 'easy' ? 6 : 9;
            
            if (dist > 50) {
                const angle = Math.atan2(nearest.y - bot.y, nearest.x - bot.x);
                bot.x += Math.cos(angle) * speed;
                bot.y += Math.sin(angle) * speed;
                io.to(room.id).emit("playerMoved", bot.id, bot.x, bot.y);
            } else if (Math.random() < (bot.botDifficulty === 'hard' ? 0.3 : 0.1)) {
                nearest.isAlive = false;
                io.to(room.id).emit("playerKilled", nearest.id);
                io.to(room.id).emit("roomUpdated", room);
                checkWinCondition(room);
            }
          }
        } else {
          // Crewmate bot
          const speed = bot.botDifficulty === 'hard' ? 10 : bot.botDifficulty === 'easy' ? 4 : 7;
          bot.x += (Math.random() - 0.5) * speed * 4;
          bot.y += (Math.random() - 0.5) * speed * 4;
          
          bot.x = Math.max(100, Math.min(1900, bot.x));
          bot.y = Math.max(100, Math.min(1400, bot.y));
          
          io.to(room.id).emit("playerMoved", bot.id, bot.x, bot.y);

          if (Math.random() < (bot.botDifficulty === 'hard' ? 0.02 : 0.005)) {
            bot.completedTasks = Math.min(bot.taskCount, bot.completedTasks + 1);
            io.to(room.id).emit("roomUpdated", room);
            checkWinCondition(room);
          }

          // Randomly "discover" bodies
          const deadBodies = Object.values(room.players).filter(p => !p.isAlive);
          const nearbyBody = deadBodies.find(b => Math.hypot(b.x - bot.x, b.y - bot.y) < 150);
          if (nearbyBody && Math.random() < 0.2) {
              room.state = "meeting";
              room.meetingPlayerId = bot.id;
              votes[room.id] = {};
              io.to(room.id).emit("meetingCalled", bot.id, nearbyBody.id);
              io.to(room.id).emit("roomUpdated", room);
          }
        }
      });
    }, 200);
  }

  function checkWinCondition(room: GameRoom) {
    const players = Object.values(room.players);
    const aliveCrew = players.filter(p => p.role === "crewmate" && p.isAlive);
    const aliveImpostors = players.filter(p => p.role === "impostor" && p.isAlive);
    
    const totalCrew = players.filter(p => p.role === "crewmate").length;
    const totalRequiredTasks = totalCrew * 5;
    const completedTasks = players.filter(p => p.role === "crewmate").reduce((acc, p) => acc + p.completedTasks, 0);

    if (aliveImpostors.length === 0) {
      endGame(room, "crewmate");
    } else if (aliveImpostors.length >= aliveCrew.length) {
      endGame(room, "impostor");
    } else if (completedTasks >= totalRequiredTasks && totalRequiredTasks > 0) {
      endGame(room, "crewmate");
    }
  }

  function endGame(room: GameRoom, winner: PlayerRole) {
    room.state = "gameover";
    room.winner = winner;
    if (botIntervals[room.id]) {
      clearInterval(botIntervals[room.id]);
      delete botIntervals[room.id];
    }
    io.to(room.id).emit("gameOver", winner);
    io.to(room.id).emit("roomUpdated", room);
  }

  // Vite and static serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
