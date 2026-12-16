import { io } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  auth: (cb) => {
    cb({ token: localStorage.getItem('token') || '' });
  },
});

export const connectStaffSocket = (role) => {
  const token = localStorage.getItem('token') || '';
  socket.auth = { token };
  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('join:role', { role, token });
};

export const connectTableSocket = (uniqueTableId) => {
  if (!uniqueTableId) return;
  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('join:table', { uniqueTableId });
};

export const connectOrderSocket = (orderId, uniqueTableId, sessionId) => {
  if (!orderId || !uniqueTableId) return;
  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('join:order', { orderId, uniqueTableId, sessionId });
};

export default socket;
