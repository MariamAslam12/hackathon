import { useContext } from 'react'
import { NotificationContext } from '../context/contexts'

export const useNotifications = () => useContext(NotificationContext)
