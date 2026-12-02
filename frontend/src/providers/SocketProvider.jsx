import { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import useAuth from '@/hooks/useAuth';
import {
  addRealtimeNotification,
  syncNotificationRead,
  incrementUnreadMessages,
  fetchNotifications,
} from '@/features/notifications/notificationSlice';

const SocketContext = createContext({
  socket: null,
  onlineAgentIds: [],
  isConnected: false,
  isReconnecting: false,
});

export function SocketProvider({ children }) {
  const dispatch = useDispatch();
  const { isAuthenticated, token, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineAgentIds, setOnlineAgentIds] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setIsConnected(false);
      setIsReconnecting(false);
      setOnlineAgentIds([]);
      return;
    }

    const socketUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.DEV ? 'http://localhost:5000' : undefined);

    const newSocket = io(socketUrl, {
      auth: { token },
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      setIsReconnecting(false);
      dispatch(fetchNotifications({ limit: 15 }));
    });

    newSocket.on('reconnect_attempt', () => {
      setIsReconnecting(true);
    });

    newSocket.on('connect_error', () => {
      setIsConnected(false);
      setIsReconnecting(true);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('notification:new', (notification) => {
      dispatch(addRealtimeNotification(notification));
      toast(notification.title, { icon: '🔔' });
    });

    newSocket.on('notification:read', (payload) => {
      dispatch(syncNotificationRead(payload));
    });

    newSocket.on('message:new', ({ comment }) => {
      if (comment?.author?._id !== user?._id) {
        dispatch(incrementUnreadMessages());
      }
    });

    newSocket.on('agents:online_list', (ids) => {
      setOnlineAgentIds(Array.isArray(ids) ? ids : []);
    });

    newSocket.on('agent:online', ({ onlineAgents }) => {
      if (Array.isArray(onlineAgents)) setOnlineAgentIds(onlineAgents);
    });

    newSocket.on('agent:offline', ({ onlineAgents }) => {
      if (Array.isArray(onlineAgents)) setOnlineAgentIds(onlineAgents);
    });

    setSocket(newSocket);

    return () => {
      newSocket.removeAllListeners();
      newSocket.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, token, user?._id, dispatch]);

  return (
    <SocketContext.Provider
      value={{ socket, onlineAgentIds, isConnected, isReconnecting }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext).socket;
}

export function useOnlineAgents() {
  return useContext(SocketContext).onlineAgentIds;
}

export function useSocketConnected() {
  return useContext(SocketContext).isConnected;
}

export function useSocketStatus() {
  const { isConnected, isReconnecting } = useContext(SocketContext);
  return { isConnected, isReconnecting };
}
