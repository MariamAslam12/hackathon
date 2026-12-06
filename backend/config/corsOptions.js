export const ALLOWED_ORIGINS = [
  'https://hackathon-taupe-mu-97.vercel.app',
  'http://localhost:5173',
]

export const corsOptions = {
  origin: ALLOWED_ORIGINS,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 204,
}
