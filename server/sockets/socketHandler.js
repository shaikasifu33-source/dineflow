/**
 * Configures Socket.IO rooms and real-time event emission for DineFlow.
 */
export const initializeSocketIO = (io) => {
  io.on('connection', (socket) => {
    // Allow clients to join role-based rooms or a specific table room
    socket.on('join:role', (role) => {
      if (['admin', 'waiter', 'kitchen', 'customer'].includes(role)) {
        socket.join(`role:${role}`);
      }
    });

    socket.on('join:table', (tableNumber) => {
      if (tableNumber) {
        socket.join(`table:${Number(tableNumber)}`);
      }
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });
};

export const emitToRoles = (req, roles, event, payload) => {
  const io = req.app.get('io');
  if (!io) return;
  roles.forEach((role) => {
    io.to(`role:${role}`).emit(event, payload);
  });
};

export const emitToTable = (req, tableNumber, event, payload) => {
  const io = req.app.get('io');
  if (!io || !tableNumber) return;
  io.to(`table:${Number(tableNumber)}`).emit(event, payload);
};
