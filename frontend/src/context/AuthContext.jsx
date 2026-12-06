import { useCallback, useEffect, useState } from 'react'
import api from '../services/api'
import { connectSocket, disconnectSocket } from '../services/socket'
import { AuthContext } from './contexts'

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('sahulat_token'))
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [walletBalancePkr, setWalletBalancePkr] = useState(0)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('sahulat_token')))

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('sahulat_token')
    if (!activeToken) {
      setUser(null)
      setProfile(null)
      setWalletBalancePkr(0)
      setLoading(false)
      return
    }
    try {
      const { data } = await api.get('/auth/me')
      setUser(data.user)
      setProfile(data.profile)
      setWalletBalancePkr(data.walletBalancePkr ?? 0)
      connectSocket(activeToken)
    } catch {
      localStorage.removeItem('sahulat_token')
      setToken(null)
      setUser(null)
      setProfile(null)
      disconnectSocket()
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const activeToken = localStorage.getItem('sahulat_token')
    if (!activeToken) return undefined

    let cancelled = false
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (cancelled) return
        setUser(data.user)
        setProfile(data.profile)
        setWalletBalancePkr(data.walletBalancePkr ?? 0)
        connectSocket(activeToken)
      })
      .catch(() => {
        if (cancelled) return
        localStorage.removeItem('sahulat_token')
        setToken(null)
        setUser(null)
        setProfile(null)
        disconnectSocket()
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleAuthSuccess = (data) => {
    localStorage.setItem('sahulat_token', data.token)
    setToken(data.token)
    setUser(data.user)
    setProfile(data.profile)
    setWalletBalancePkr(data.walletBalancePkr ?? 0)
    connectSocket(data.token)
    return data
  }

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    return handleAuthSuccess(data)
  }

  const registerCustomer = async (payload) => {
    const { data } = await api.post('/auth/register', payload)
    return handleAuthSuccess(data)
  }

  const registerProvider = async (payload) => {
    const { data } = await api.post('/auth/register-provider', payload)
    return handleAuthSuccess(data)
  }

  const registerAdmin = async (payload) => {
    const { data } = await api.post('/auth/register-admin', payload)
    return handleAuthSuccess(data)
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Ignore network errors on client logout
    }
    localStorage.removeItem('sahulat_token')
    setToken(null)
    setUser(null)
    setProfile(null)
    setWalletBalancePkr(0)
    disconnectSocket()
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        profile,
        walletBalancePkr,
        setWalletBalancePkr,
        loading,
        login,
        registerCustomer,
        registerProvider,
        registerAdmin,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
