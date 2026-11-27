import { Server, Socket } from 'socket.io';
import { prisma } from '../config/db.js';
import { verifyToken, TokenPayload } from '../utils/token.js';

let ioInstance: Server | null = null;

export function initializeSockets(io: Server): void {
  ioInstance = io;

  // Socket authentication middleware
  io.use((socket: Socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return next(new Error('Authentication error: Missing token'));
    }

    const payload = verifyToken(token);
    if (!payload) {
      return next(new Error('Authentication error: Invalid token'));
    }

    socket.data.user = payload as TokenPayload;
    next();
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as TokenPayload;

    // Join room for this specific user to receive personal notifications
    socket.join(`user:${user.userId}`);
    if (user.companyId) {
      socket.join(`company:${user.companyId}`);
    }

    // Join ticket chat room
    socket.on('join_ticket', async (ticketId: string) => {
      // Security check: If client, verify ticket belongs to user's company
      if (user.role === 'CLIENT') {
        const ticket = await prisma.ticket.findUnique({
          where: { id: ticketId },
          select: { companyId: true },
        });
        if (!ticket || ticket.companyId !== user.companyId) {
          socket.emit('error', 'Доступ к чату данной заявки запрещён');
          return;
        }
      }

      socket.join(`ticket:${ticketId}`);
    });

    socket.on('leave_ticket', (ticketId: string) => {
      socket.leave(`ticket:${ticketId}`);
    });

    // Real-time typing indicators
    socket.on('typing', ({ ticketId, isTyping }: { ticketId: string; isTyping: boolean }) => {
      socket.to(`ticket:${ticketId}`).emit('user_typing', {
        userId: user.userId,
        fullName: user.fullName,
        isTyping,
      });
    });

    socket.on('disconnect', () => {
      // Cleanup
    });
  });
}

/**
 * Broadcast new message to ticket room
 * If isInternal is true, sends ONLY to staff, strips from client
 */
export function broadcastTicketMessage(ticketId: string, message: any): void {
  if (!ioInstance) return;

  if (message.isInternal) {
    // Only emit to sockets where role != CLIENT
    const room = ioInstance.sockets.adapter.rooms.get(`ticket:${ticketId}`);
    if (room) {
      for (const socketId of room) {
        const clientSocket = ioInstance.sockets.sockets.get(socketId);
        if (clientSocket && clientSocket.data.user?.role !== 'CLIENT') {
          clientSocket.emit('new_message', message);
        }
      }
    }
  } else {
    // Public message, send to everyone in ticket room
    ioInstance.to(`ticket:${ticketId}`).emit('new_message', message);
  }
}

/**
 * Broadcast ticket updates (status change, assignment, etc.)
 */
export function notifyTicketUpdate(ticketId: string, event: string, data: any): void {
  if (!ioInstance) return;
  ioInstance.to(`ticket:${ticketId}`).emit(event, data);
  // Also notify company channel
  if (data.companyId) {
    ioInstance.to(`company:${data.companyId}`).emit(event, data);
  }
}
