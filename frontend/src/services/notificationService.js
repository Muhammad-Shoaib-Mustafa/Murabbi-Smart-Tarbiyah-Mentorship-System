
import { io } from 'socket.io-client';
import { API_BASE, getAuthToken } from './api';

let socket;

export function connectNotificationSocket(onNotification) {
  const token = getAuthToken();

  if (!token) return () => {};

  const serverUrl = API_BASE.replace(/\/api\/?$/, '');

  if (socket) {
    socket.disconnect();
  }

  socket = io(serverUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 8
  });

  socket.on('notification:new', onNotification);

  return () => {
    if (socket) {
      socket.off('notification:new', onNotification);
      socket.disconnect();
      socket = null;
    }
  };
}
