import React, { useEffect, useState, useRef } from 'react';
import { Stage, Layer, Rect, Circle, Text, Group, Line } from 'react-konva';
import socket from '../socket';
import { GameRoom, Player } from '../gameTypes';

interface GameViewportProps {
  room: GameRoom;
  userId: string;
  onTaskTrigger: () => void;
}

// Map configuration
const MAP_WIDTH = 2000;
const MAP_HEIGHT = 1500;
const ROOMS = [
  { name: 'القاعة الكبرى', x: 800, y: 600, w: 400, h: 300, color: '#1a1a1a' },
  { name: 'الساحة المركزية', x: 850, y: 950, w: 300, h: 300, color: '#1a1a1a' },
  { name: 'المحركات', x: 200, y: 300, w: 300, h: 400, color: '#1a1a1a' },
  { name: 'الملاحة', x: 1400, y: 400, w: 300, h: 300, color: '#1a1a1a' },
  { name: 'المختبر', x: 900, y: 150, w: 300, h: 250, color: '#1a1a1a' },
  { name: 'الأمن', x: 500, y: 900, w: 250, h: 250, color: '#1a1a1a' },
];

const TASKS = [
  { id: 't1', roomId: 'المحركات', x: 350, y: 500 },
  { id: 't2', roomId: 'الملاحة', x: 1550, y: 550 },
  { id: 't3', roomId: 'المختبر', x: 1050, y: 250 },
];

export default function GameViewport({ room, userId, onTaskTrigger }: GameViewportProps) {
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const me = room.players[userId];
  const lastEmitRef = useRef<number>(0);

  useEffect(() => {
    const handleResize = () => setDimensions({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!me || !me.isAlive || room.state !== 'playing') return;
      
      let nextX = me.x;
      let nextY = me.y;
      const speed = 15;

      if (e.key === 'ArrowUp' || e.key === 'w') nextY -= speed;
      if (e.key === 'ArrowDown' || e.key === 's') nextY += speed;
      if (e.key === 'ArrowLeft' || e.key === 'a') nextX -= speed;
      if (e.key === 'ArrowRight' || e.key === 'd') nextX += speed;

      // Basic bounds
      nextX = Math.max(50, Math.min(MAP_WIDTH - 50, nextX));
      nextY = Math.max(50, Math.min(MAP_HEIGHT - 50, nextY));

      if (nextX !== me.x || nextY !== me.y) {
        // Optimized emit
        if (Date.now() - lastEmitRef.current > 30) {
          socket.emit('move', nextX, nextY);
          lastEmitRef.current = Date.now();
        }
        
        // Attack check for everyone
        if (e.key === 'q' || e.key === 'f') {
            const nearestVictim = Object.values(room.players).find(p => 
                p.id !== userId && p.isAlive && Math.hypot(p.x - nextX, p.y - nextY) < 100
            );
            if (nearestVictim) socket.emit('kill', nearestVictim.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [me, room.state, userId, onTaskTrigger]);

  if (!me) return null;

  // Camera math
  const scale = 1;
  const offsetX = dimensions.width / 2 - me.x * scale;
  const offsetY = dimensions.height / 2 - me.y * scale;

  return (
    <Stage width={dimensions.width} height={dimensions.height} className="bg-black cursor-crosshair">
      <Layer x={offsetX} y={offsetY} scaleX={scale} scaleY={scale}>
        {/* Deep Space Background */}
        <Rect x={-1000} y={-1000} width={4000} height={3500} fill="#050505" />
        
        {/* Draw Map Grid */}
        {Array.from({ length: 40 }).map((_, i) => (
           <Line key={`h-${i}`} points={[-1000, i * 100, 3000, i * 100]} stroke="#ffffff05" strokeWidth={1} />
        ))}
        {Array.from({ length: 40 }).map((_, i) => (
           <Line key={`v-${i}`} points={[i * 100, -1000, i * 100, 2500]} stroke="#ffffff05" strokeWidth={1} />
        ))}

        {/* Draw Rooms */}
        {ROOMS.map(roomDef => (
          <Group key={roomDef.name}>
            <Rect 
              x={roomDef.x} 
              y={roomDef.y} 
              width={roomDef.w} 
              height={roomDef.h} 
              fill={roomDef.color} 
              stroke="#ffffff10" 
              strokeWidth={1}
              cornerRadius={20}
            />
          </Group>
        ))}

        {/* Battle Royale Zone */}
        <Circle 
          x={room.zoneCenterX} 
          y={room.zoneCenterY} 
          radius={room.zoneRadius} 
          stroke="#ef4444" 
          strokeWidth={5} 
          dash={[15, 15]}
        />
        <Circle 
          x={room.zoneCenterX} 
          y={room.zoneCenterY} 
          radius={room.zoneRadius + 2000} 
          stroke="#ef444420" 
          strokeWidth={4000} 
        />

        {/* Task Stations */}
        {TASKS.map(task => (
           <Group key={task.id}>
             <Circle x={task.x} y={task.y} radius={25} fill="#fbbf2430" />
             <Circle x={task.x} y={task.y} radius={15} fill="#fbbf24" shadowBlur={10} shadowColor="#fbbf24" />
             <Text x={task.x - 20} y={task.y - 45} text="مهمة" fill="#fbbf24" fontSize={12} fontStyle="bold" />
           </Group>
        ))}

        {/* Draw Dead Bodies */}
        {Object.values(room.players).map(p => {
          if (p.isAlive) return null;
          return (
            <Group key={`dead-${p.id}`} x={p.x} y={p.y}>
              <Rect width={40} height={20} fill={p.color} x={-20} y={-10} cornerRadius={10} opacity={0.6} />
              <Circle radius={10} fill="#ff0000" x={0} y={0} opacity={0.3} />
            </Group>
          );
        })}

        {/* Draw Players */}
        {Object.values(room.players).map(p => {
          if (!p.isAlive) return null;
          const isMe = p.id === userId;
          return (
            <Group key={p.id} x={p.x} y={p.y} className="transition-all duration-100 ease-out">
               {/* Player Body */}
               <Rect 
                width={44} 
                height={55} 
                fill={p.color} 
                x={-22} 
                y={-45} 
                cornerRadius={12} 
                stroke="#000" 
                strokeWidth={3} 
               />
               {/* Visor */}
               <Rect 
                width={30} 
                height={18} 
                fill="#8BE9FD" 
                x={-10} 
                y={-38} 
                cornerRadius={8} 
                stroke="#000" 
                strokeWidth={2} 
               />
               {/* Visor Glint */}
               <Rect width={8} height={4} fill="#fff" x={-2} y={-35} cornerRadius={2} opacity={0.5} />
               
               {/* Health Bar */}
               <Rect 
                 width={44} 
                 height={6} 
                 fill="#1e293b" 
                 x={-22} 
                 y={-60} 
                 cornerRadius={3}
               />
               <Rect 
                 width={(p.health / 100) * 44} 
                 height={6} 
                 fill={p.health > 50 ? "#22c55e" : p.health > 25 ? "#f59e0b" : "#ef4444"} 
                 x={-22} 
                 y={-60} 
                 cornerRadius={3}
               />

               {/* Player Name */}
               <Text 
                text={p.name} 
                x={-50} 
                y={-80} 
                width={100} 
                align="center" 
                fill={isMe ? "#fff" : "#ffffff80"} 
                fontSize={12} 
                fontStyle="bold" 
               />
            </Group>
          );
        })}
      </Layer>

      {/* Minimap UI could go here */}
    </Stage>
  );
}
