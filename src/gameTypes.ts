export type PlayerRole = 'combatant';
export type GameState = 'lobby' | 'playing' | 'gameover';

export interface Point {
  x: number;
  y: number;
}

export interface Player {
  id: string;
  name: string;
  role?: PlayerRole;
  x: number;
  y: number;
  isAlive: boolean;
  color: string;
  isReady: boolean;
  currentRoomId?: string;
  health: number;
  isBot?: boolean;
  botDifficulty?: 'easy' | 'normal' | 'hard';
}

export interface GameRoom {
  id: string;
  players: Record<string, Player>;
  state: GameState;
  winner?: string; // Winner ID or 'bots'/'players'
  zoneRadius: number;
  zoneCenterX: number;
  zoneCenterY: number;
}

export interface ServerToClientEvents {
  roomUpdated: (room: GameRoom) => void;
  gameStarted: (role: PlayerRole) => void;
  playerMoved: (playerId: string, x: number, y: number) => void;
  playerKilled: (victimId: string) => void;
  meetingCalled: (reporterId: string, deadPlayerId?: string) => void;
  voteCast: (voterId: string, targetId: string | 'skip') => void;
  meetingEnded: (ejectedPlayerId: string | null) => void;
  gameOver: (winner: PlayerRole) => void;
}

export interface ClientToServerEvents {
  joinRoom: (roomId: string, name: string) => void;
  addBot: (difficulty: 'easy' | 'normal' | 'hard') => void;
  setReady: (ready: boolean) => void;
  move: (x: number, y: number) => void;
  kill: (victimId: string) => void;
  reportBody: (deadPlayerId: string) => void;
  callEmergency: () => void;
  castVote: (targetId: string | 'skip') => void;
  completeTask: () => void;
}
