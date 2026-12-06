import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './config/db.js'
import { corsOptions } from './config/corsOptions.js'
import { notFound, errorHandler } from './middleware/errorMiddleware.js'

import authRoutes from './routes/authRoutes.js'
import serviceRoutes from './routes/serviceRoutes.js'
import providerRoutes from './routes/providerRoutes.js'
import bookingRoutes from './routes/bookingRoutes.js'
import walletRoutes from './routes/walletRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import assistantRoutes from './routes/assistantRoutes.js'

dotenv.config()

const app = express()

app.use(cors(corsOptions))
app.options('/{*splat}', cors(corsOptions))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Sahulat API is running!',
    timestamp: new Date().toISOString(),
  })
})

// Ensure MongoDB is connected on serverless cold starts
app.use(async (req, res, next) => {
  try {
    await connectDB()
    return next()
  } catch (error) {
    return next(error)
  }
})

// API Routes (private uploads folder is intentionally never mounted as static)
app.use('/api/auth', authRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/providers', providerRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/wallet', walletRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/assistant', assistantRoutes)

app.use(notFound)
app.use(errorHandler)

const PORT = process.env.PORT || 5000

const startServer = async () => {
  await connectDB()
  app.listen(PORT, () => {
    console.log(`Sahulat server running on port ${PORT}`)
  })
}

if (!process.env.VERCEL) {
  startServer()
}

export default app
