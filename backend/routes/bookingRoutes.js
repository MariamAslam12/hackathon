import express from 'express'
import { body } from 'express-validator'
import {
  createBooking,
  getMyBookings,
  getBookingById,
  trackBookingPublic,
  updateBookingStatus,
  createBookingReview,
} from '../controllers/bookingController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'

const router = express.Router()

// Public limited tracking route (no PII)
router.get('/track/:trackingNumber', trackBookingPublic)

router.use(protect)

router.post(
  '/',
  authorize('customer'),
  [
    body('serviceId').notEmpty().withMessage('Service is required'),
    body('providerId').notEmpty().withMessage('Provider is required'),
    body('scheduledDate').notEmpty().withMessage('Scheduled date is required'),
    body('area').trim().notEmpty().withMessage('Karachi area is required'),
    validateRequest,
  ],
  createBooking,
)

router.get('/', getMyBookings)
router.get('/:id', getBookingById)
router.patch(
  '/:id/status',
  [body('status').trim().notEmpty().withMessage('New status is required'), validateRequest],
  updateBookingStatus,
)
router.post(
  '/:id/review',
  authorize('customer'),
  [body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'), validateRequest],
  createBookingReview,
)

export default router
