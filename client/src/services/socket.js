import { io } from 'socket.io-client';

// Connects through the Vite /socket.io proxy in dev, or same-origin in production
const socket = io({
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

export default socket;