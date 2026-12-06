import axios from 'axios'

const DEFAULT_DEV_API_URL = 'http://localhost:5000/api'
const DEFAULT_PROD_API_URL = 'https://hackathon-taupe-mu-97.vercel.app/api'

export const isLocalHostUrl = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url)

export const isLocalBrowser = () =>
  typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)

const resolveApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL?.trim()
  const fallbackUrl = import.meta.env.DEV ? DEFAULT_DEV_API_URL : DEFAULT_PROD_API_URL

  const selectedUrl =
    envUrl && (import.meta.env.DEV || isLocalBrowser() || !isLocalHostUrl(envUrl))
      ? envUrl
      : fallbackUrl

  const normalizedUrl = selectedUrl.replace(/\/+$/, '')
  return normalizedUrl.endsWith('/api') ? normalizedUrl : `${normalizedUrl}/api`
}

export const API_BASE_URL = resolveApiBaseUrl()

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sahulat_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api
