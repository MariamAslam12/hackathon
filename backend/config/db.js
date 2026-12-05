import mongoose from 'mongoose'

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Skips connection gracefully when MONGO_URI is not configured yet.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim()

  if (!mongoUri) {
    console.warn('MONGO_URI not set in .env; skipping MongoDB connection.')
    return null
  }

  try {
    const conn = await mongoose.connect(mongoUri)
    console.log(`MongoDB connected: ${conn.connection.host}`)
    return conn
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`)
    process.exit(1)
  }
}

export default connectDB
