import { io } from 'socket.io-client'
import { API_BASE_URL, isLocalBrowser, isLocalHostUrl } from './api'

const resolveSocketUrl = () => {
  const envSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim()
  const derivedSocketUrl = API_BASE_URL.replace(/\/api\/?$/, '')

  const selectedUrl =
    envSocketUrl && (import.meta.env.DEV || isLocalBrowser() || !isLocalHostUrl(envSocketUrl))
      ? envSocketUrl
      : derivedSocketUrl

  return selectedUrl.replace(/\/+$/, '')
}

const SOCKET_URL = resolveSocketUrl()

let socket = null

export const connectSocket = (token) => {
  if (!token) return null
  if (socket && socket.connected) return socket
  if (socket) socket.disconnect()

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  })

  return socket
}

export const getSocket = () => socket

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
