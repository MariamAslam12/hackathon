import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://hackathon-taupe-mu-97.vercel.app/'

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
