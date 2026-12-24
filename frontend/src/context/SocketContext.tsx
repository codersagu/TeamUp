import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { NotificationItem } from '../types';
import { apiRequest, getSocketBaseUrl, getStoredToken } from '../utils/api';
import { useAuth } from './AuthContext';

interface SocketContextValue {
  socket: Socket | null;
  notifications: NotificationItem[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      const data = await apiRequest<{ notifications: NotificationItem[] }>('/notifications');
      setNotifications(data.notifications);
    } catch {
      // Ignore transient errors when backend/DB is offline
    }
  }, [user]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    const token = getStoredToken();
    if (!user || !token) {
      setSocket(null);
      return;
    }

    const client = io(getSocketBaseUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    client.on('notification:new', (notif: NotificationItem) => {
      setNotifications((prev) => [notif, ...prev]);
    });

    setSocket(client);
    return () => {
      client.disconnect();
    };
  }, [user]);

  const markAsRead = async (id: number) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) =>
      prev.map((n) => (n.notificationId === id ? { ...n, isRead: 1 } : n))
    );
  };

  const markAllAsRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: 1 })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        unreadCount,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used inside SocketProvider');
  }
  return ctx;
}
