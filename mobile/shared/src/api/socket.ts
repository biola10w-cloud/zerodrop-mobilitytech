import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/useAuthStore';

let socket: Socket | null = null;

/**
 * Lazily creates a single shared socket connection authenticated with the
 * current access token. Reused across screens so we don't reconnect per-screen.
 */
export function getSocket(baseURL: string): Socket {
  const { accessToken } = useAuthStore.getState();

  if (!socket) {
    socket = io(baseURL, {
      auth: { token: accessToken },
      transports: ['websocket'],
      autoConnect: true,
    });
  } else if (socket.auth && (socket.auth as { token?: string }).token !== accessToken) {
    // Access token rotated since the socket was created — reconnect with the fresh one
    socket.auth = { token: accessToken };
    socket.disconnect().connect();
  }

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

/**
 * Convenience hook: joins a booking's room for the lifetime of the screen,
 * so technician-location and chat events scope correctly to that booking.
 */
export function useBookingRoom(baseURL: string, bookingId: string | undefined) {
  const joinedRef = useRef(false);

  useEffect(() => {
    if (!bookingId) return;
    const s = getSocket(baseURL);
    s.emit('booking:join', bookingId);
    joinedRef.current = true;

    return () => {
      joinedRef.current = false;
    };
  }, [baseURL, bookingId]);

  return getSocket(baseURL);
}
