import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      transports: ['websocket'],
    });
  }
  return socket;
};

export const connectSocket = (user) => {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
    s.on('connect', () => {
      s.emit('user:join', { uid: user.uid, role: user.role });
    });
  }
  return s;
};

export const disconnectSocket = () => {
  if (socket?.connected) {
    socket.disconnect();
  }
};

export const joinWeekRoom = (weekId) => {
  socket?.emit('week:join', weekId);
};

export const leaveWeekRoom = (weekId) => {
  socket?.emit('week:leave', weekId);
};

export const emitTyping = (weekId, section, uid, name) => {
  socket?.emit('section:typing', { weekId, section, uid, name });
};

export const emitStopTyping = (weekId, section) => {
  socket?.emit('section:stopTyping', { weekId, section });
};
