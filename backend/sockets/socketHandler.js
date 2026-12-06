import { Server } from 'socket.io'
import User from '../models/User.js'
import Booking from '../models/Booking.js'
import Provider from '../models/Provider.js'
import { verifyToken } from '../utils/tokenUtils.js'

let ioInstance = null

export const initSocketIO = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  })

  // JWT-authenticated Socket.IO handshake
  ioInstance.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace('Bearer ', '')

      if (!rawToken) {
        return next(new Error('Unauthorized: missing token'))
      }

      const decoded = verifyToken(rawToken)
      const user = await User.findById(decoded.id).select('-password').lean()
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized: user unavailable'))
      }

      socket.user = user
      return next()
    } catch (error) {
      return next(new Error('Unauthorized: invalid token'))
    }
  })

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString()
    const role = socket.user.role

    // Join authorized personal room
    socket.join(`user:${userId}`)

    // Join authorized role room (strictly server-enforced)
    if (role === 'admin') {
      socket.join('role:admin')
    } else if (role === 'provider') {
      socket.join('role:provider')
    } else if (role === 'customer') {
      socket.join('role:customer')
    }

    // Authorized subscription to a specific booking's live timeline
    socket.on('booking:subscribe', async (bookingId) => {
      try {
        if (!bookingId) return
        const booking = await Booking.findById(bookingId).lean()
        if (!booking) return

        let authorized = role === 'admin'
        if (booking.customerUser && booking.customerUser.toString() === userId) {
          authorized = true
        }
        if (booking.providerUser && booking.providerUser.toString() === userId) {
          authorized = true
        }
        if (!authorized && role === 'provider') {
          const prov = await Provider.findOne({ user: userId }, '_id').lean()
          if (prov && booking.provider.toString() === prov._id.toString()) {
            authorized = true
          }
        }

        if (authorized) {
          socket.join(`booking:${bookingId}`)
        } else {
          socket.emit('socket:error', { message: 'Forbidden: cannot subscribe to this booking' })
        }
      } catch {
        // Ignore invalid ObjectId probes safely
      }
    })

    socket.on('booking:unsubscribe', (bookingId) => {
      if (bookingId) socket.leave(`booking:${bookingId}`)
    })
  })

  return ioInstance
}

export const getIO = () => ioInstance

export const emitToUser = (userId, event, data) => {
  if (!ioInstance || !userId) return
  ioInstance.to(`user:${userId.toString()}`).emit(event, data)
}

export const emitToBooking = (bookingId, event, data) => {
  if (!ioInstance || !bookingId) return
  ioInstance.to(`booking:${bookingId.toString()}`).emit(event, data)
}

export const emitToAdmins = (event, data) => {
  if (!ioInstance) return
  ioInstance.to('role:admin').emit(event, data)
}
