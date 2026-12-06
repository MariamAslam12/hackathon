import express from 'express'
import { body } from 'express-validator'
import {
  registerCustomer,
  registerProvider,
  registerAdmin,
  login,
  logout,
  getMe,
  updateProfile,
} from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'

const router = express.Router()

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    validateRequest,
  ],
  registerCustomer,
)

router.post(
  '/register-provider',
  [
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('serviceId').notEmpty().withMessage('Service selection is required'),
    validateRequest,
  ],
  registerProvider,
)

router.post(
  '/register-admin',
  [
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('inviteCode').trim().notEmpty().withMessage('Admin invite code is required'),
    validateRequest,
  ],
  registerAdmin,
)

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  login,
)

router.post('/logout', logout)
router.get('/me', protect, getMe)
router.put('/profile', protect, updateProfile)

export default router
