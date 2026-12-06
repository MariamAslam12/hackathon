import mongoose from 'mongoose'

let connectionPromise = null

/**
 * Connect to MongoDB using MONGO_URI from environment variables.
 * Caches active/in-flight connections for serverless environments and skips gracefully when MONGO_URI is unset.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  const mongoUri = process.env.MONGO_URI?.trim()

  if (!mongoUri) {
    console.warn('MONGO_URI not set in .env; skipping MongoDB connection.')
    return null
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(mongoUri)
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`)
        return conn
      })
      .catch((error) => {
        connectionPromise = null
        console.error(`MongoDB connection error: ${error.message}`)
        if (!process.env.VERCEL) {
          process.exit(1)
        }
        throw error
      })
  }

  return connectionPromise
}

export default connectDB
