import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { getSocket } from '../services/socket'
import { useAuth } from '../hooks/useAuth'
import { NotificationContext } from './contexts'

export const NotificationProvider = ({ children }) => {
  const { user, token } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchNotifications = useCallback(async () => {
    if (!user || !token) return
    try {
      const { data } = await api.get('/notifications')
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } catch {
      // Silent fail if unauthenticated
    }
  }, [user, token])

  useEffect(() => {
    if (!user || !token) return undefined
    let cancelled = false
    api
      .get('/notifications')
      .then(({ data }) => {
        if (cancelled) return
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user, token])

  useEffect(() => {
    if (!user || !token) return undefined
    const socket = getSocket()
    if (!socket) return undefined

    const onNewNotification = (notif) => {
      setNotifications((prev) => [notif, ...prev])
      setUnreadCount((prev) => prev + 1)
      toast(notif.title ? `${notif.title}: ${notif.message}` : notif.message, {
        icon: '🔔',
      })
    }

    socket.on('notification:new', onNewNotification)
    return () => {
      socket.off('notification:new', onNewNotification)
    }
  }, [user, token])

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch {
      // Ignore
    }
  }

  const markAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
    } catch {
      // Ignore
    }
  }

  return (
    <NotificationContext.Provider
      value={{
        notifications: user ? notifications : [],
        unreadCount: user ? unreadCount : 0,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}
