/**
 * Socket.IO Configuration
 * Enforces JWT authentication, authorizes ticket room membership against MongoDB,
 * and tracks online/offline agent presence.
 */

const { Server } = require('socket.io');
const { verifyAccessToken } = require('../utils/tokenUtils');
const { ROLES } = require('../utils/constants');
const Ticket = require('../models/Ticket');

let io;

// Map<userId, Set<socketId>> for tracking online agents/staff
const onlineAgentsMap = new Map();

const getOnlineAgentIds = () => Array.from(onlineAgentsMap.keys());

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Strict JWT authentication middleware
  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = verifyAccessToken(token);
      socket.userId = decoded.id.toString();
      socket.userRole = decoded.role;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, userRole } = socket;

    // Join personal & role rooms
    socket.join(`user:${userId}`);
    if ([ROLES.ADMIN].includes(userRole)) {
      socket.join('admins');
    } else if (userRole === ROLES.AGENT) {
      socket.join('agents');
    }

    // Track online/offline agent presence
    const isStaff = [ROLES.AGENT, ROLES.ADMIN].includes(
      userRole
    );
    if (isStaff) {
      const wasOffline = !onlineAgentsMap.has(userId);
      if (!onlineAgentsMap.has(userId)) {
        onlineAgentsMap.set(userId, new Set());
      }
      onlineAgentsMap.get(userId).add(socket.id);

      if (wasOffline) {
        io.emit('agent:online', {
          userId,
          onlineAgents: getOnlineAgentIds(),
        });
      }
    }

    // Send current online agents list to newly connected socket
    socket.emit('agents:online_list', getOnlineAgentIds());

    // Authorize ticket room membership before joining
    const handleJoinTicket = async (ticketId) => {
      try {
        if (!ticketId) return;
        const ticket = await Ticket.findOne({
          _id: ticketId,
          isDeleted: false,
        }).select('customer assignedAgent');

        if (!ticket) {
          socket.emit('room_error', { message: 'Ticket not found' });
          return;
        }

        const isAdmin = [ROLES.ADMIN].includes(userRole);
        const isAssignedAgent =
          userRole === ROLES.AGENT &&
          ticket.assignedAgent?.toString() === userId;
        const isOwnerCustomer =
          userRole === ROLES.CUSTOMER &&
          ticket.customer?.toString() === userId;

        if (!isAdmin && !isAssignedAgent && !isOwnerCustomer) {
          socket.emit('room_error', {
            message: 'Unauthorized to join this ticket room',
          });
          return;
        }

        socket.join(`ticket:${ticketId}`);
      } catch {
        socket.emit('room_error', { message: 'Failed to join ticket room' });
      }
    };

    const handleLeaveTicket = (ticketId) => {
      if (ticketId) {
        socket.leave(`ticket:${ticketId}`);
      }
    };

    socket.on('join_ticket', handleJoinTicket);
    socket.on('ticket:join', handleJoinTicket);
    socket.on('leave_ticket', handleLeaveTicket);
    socket.on('ticket:leave', handleLeaveTicket);

    // Typing indicators scoped to authorized ticket room
    socket.on('typing:start', ({ ticketId, userName }) => {
      if (!ticketId || !socket.rooms.has(`ticket:${ticketId}`)) return;
      socket.to(`ticket:${ticketId}`).emit('typing:start', {
        ticketId,
        userId,
        userName: userName || 'Someone',
      });
    });

    socket.on('typing:stop', ({ ticketId }) => {
      if (!ticketId || !socket.rooms.has(`ticket:${ticketId}`)) return;
      socket.to(`ticket:${ticketId}`).emit('typing:stop', {
        ticketId,
        userId,
      });
    });

    socket.on('disconnect', () => {
      if (isStaff && onlineAgentsMap.has(userId)) {
        const sockets = onlineAgentsMap.get(userId);
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineAgentsMap.delete(userId);
          io.emit('agent:offline', {
            userId,
            onlineAgents: getOnlineAgentIds(),
          });
        }
      }
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error(
      'Socket.IO has not been initialized. Call initializeSocket(server) first.'
    );
  }
  return io;
};

const emitToRoom = (room, event, payload) => {
  try {
    if (io) {
      io.to(room).emit(event, payload);
    }
  } catch (err) {
    console.error(`Socket emit failed (${event} -> ${room}):`, err.message);
  }
};

module.exports = { initializeSocket, getIO, emitToRoom, getOnlineAgentIds };
