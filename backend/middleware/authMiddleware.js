import User from '../models/User.js'
import { verifyToken } from '../utils/tokenUtils.js'

/**
 * Verify JWT bearer token and attach authenticated user to req.user.
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized: missing token' })
    }

    const token = authHeader.split(' ')[1]
    if (!token) {
      return res.status(401).json({ message: 'Not authorized: invalid token format' })
    }

    const decoded = verifyToken(token)
    const user = await User.findById(decoded.id).select('-password')

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Not authorized: user account unavailable' })
    }

    req.user = user
    return next()
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized: invalid or expired token' })
  }
}

/**
 * Enforce role-based access control on the backend.
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' })
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied: requires ${allowedRoles.join(' or ')} role`,
      })
    }
    return next()
  }
}
