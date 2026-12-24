import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env.js';
import { verifyAuthToken, type AuthUser } from '../middleware/auth.js';

let io: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.nodeEnv === 'production' ? true : env.allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !token) {
      next(new Error('Authentication required'));
      return;
    }
    try {
      const user = verifyAuthToken(token);
      socket.data.user = user;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as AuthUser;
    socket.join(`user:${user.userId}`);

    socket.on('team:join', (teamId: number) => {
      if (Number.isInteger(teamId) && teamId > 0) {
        socket.join(`team:${teamId}`);
      }
    });

    socket.on('team:leave', (teamId: number) => {
      if (Number.isInteger(teamId) && teamId > 0) {
        socket.leave(`team:${teamId}`);
      }
    });
  });

  return io;
}

export function emitTeamMessage(teamId: number, payload: unknown): void {
  io?.to(`team:${teamId}`).emit('team:message', payload);
}

export function emitDirectMessage(userId: number, payload: unknown): void {
  io?.to(`user:${userId}`).emit('direct:message', payload);
}

export function emitUserNotification(userId: number, payload: unknown): void {
  io?.to(`user:${userId}`).emit('notification:new', payload);
}
