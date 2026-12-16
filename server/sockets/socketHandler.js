import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Table from '../models/Table.js';
import Order from '../models/Order.js';

/**
 * Configures Socket.IO rooms and real-time event emission for DineFlow.
 * Enforces JWT verification for staff/admin rooms and uniqueTableId/session checks
 * for customer table and order tracking rooms.
 */
export const initializeSocketIO = (io) => {
  io.on('connection', (socket) => {
    // Join staff/admin role rooms only after verifying JWT against MongoDB
    socket.on('join:role', async (payload) => {
      try {
        const requestedRole = typeof payload === 'string' ? payload : payload?.role;
        const token =
          (typeof payload === 'object' && payload?.token) ||
          socket.handshake.auth?.token;

        if (!['admin', 'waiter', 'kitchen'].includes(requestedRole) || !token) {
          return;
        }

        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || 'fallback_secret_key'
        );
        const user = await User.findById(decoded.id).select('role isActive');
        if (!user || !user.isActive) return;

        // Admin may subscribe to admin, waiter, or kitchen rooms; staff only to their own role
        if (user.role === 'admin' || user.role === requestedRole) {
          socket.join(`role:${requestedRole}`);
        }
      } catch {
        // Ignore invalid token attempts
      }
    });

    // Join a verified table room using unpredictable uniqueTableId
    socket.on('join:table', async (payload) => {
      try {
        const uniqueTableId =
          typeof payload === 'string' ? payload : payload?.uniqueTableId;
        if (!uniqueTableId) return;

        const table = await Table.findOne({ uniqueTableId: String(uniqueTableId).trim() }).select(
          '_id uniqueTableId'
        );
        if (!table) return;

        socket.join(`table:${table.uniqueTableId}`);
      } catch {
        // Ignore invalid table join
      }
    });

    // Join an isolated order tracking room scoped to verified table/session
    socket.on('join:order', async ({ orderId, uniqueTableId, sessionId } = {}) => {
      try {
        if (!orderId || !uniqueTableId) return;
        const order = await Order.findById(orderId).select(
          '_id uniqueTableId customerSessionId'
        );
        if (!order) return;
        if (order.uniqueTableId !== String(uniqueTableId).trim()) return;
        if (
          order.customerSessionId &&
          sessionId &&
          order.customerSessionId !== String(sessionId).trim()
        ) {
          return;
        }

        socket.join(`order:${order._id}`);
        socket.join(`table:${order.uniqueTableId}`);
      } catch {
        // Ignore unauthorized order room join
      }
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });
};

/**
 * Emits a Socket.IO event to one or more rooms in a single call so Socket.IO
 * deduplicates delivery if a socket belongs to multiple rooms.
 */
export const emitToRooms = (req, rooms, event, payload) => {
  const io = req.app.get('io');
  if (!io || !Array.isArray(rooms) || rooms.length === 0) return;
  let broadcaster = io;
  for (const room of rooms) {
    if (room) broadcaster = broadcaster.to(room);
  }
  broadcaster.emit(event, payload);
};

export const emitToRoles = (req, roles, event, payload) => {
  emitToRooms(
    req,
    roles.map((r) => `role:${r}`),
    event,
    payload
  );
};

export const emitToTable = (req, uniqueTableId, event, payload) => {
  if (!uniqueTableId) return;
  emitToRooms(req, [`table:${uniqueTableId}`], event, payload);
};

export const emitToOrder = (req, orderId, event, payload) => {
  if (!orderId) return;
  emitToRooms(req, [`order:${orderId}`], event, payload);
};
