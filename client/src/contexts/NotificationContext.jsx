import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getSocket, connectSocket, disconnectSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';

const NotificationContext = createContext(null);

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [typingUsers, setTypingUsers] = useState({});

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/notifications');
      const notifs = res.data.notifications || [];
      setNotifications(notifs);
      setUnreadCount(notifs.filter(n => !n.isRead).length);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();

    const socket = connectSocket(user);

    socket.on('notification:received', (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      toast(notification.message, { icon: '🔔', duration: 4000 });
    });

    socket.on('users:online', setOnlineUsers);

    socket.on('section:typing', ({ section, uid, name }) => {
      setTypingUsers(prev => ({ ...prev, [section]: { uid, name } }));
    });

    socket.on('section:stopTyping', ({ section }) => {
      setTypingUsers(prev => {
        const next = { ...prev };
        delete next[section];
        return next;
      });
    });

    return () => {
      socket.off('notification:received');
      socket.off('users:online');
      socket.off('section:typing');
      socket.off('section:stopTyping');
    };
  }, [user, fetchNotifications]);

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllRead = async () => {
    await api.put('/notifications/read-all');
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount, onlineUsers, typingUsers,
      fetchNotifications, markRead, markAllRead,
    }}>
      {children}
    </NotificationContext.Provider>
  );
};
