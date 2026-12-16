import { io } from 'socket.io-client';
import { getSocketUrl } from './env';

const SOCKET_URL = getSocketUrl();

const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  transports: ['websocket', 'polling'],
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
