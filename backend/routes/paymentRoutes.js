import express from 'express'
import { body } from 'express-validator'
import {
  payForBooking,
  getMyPayments,
  getBookingReceipt,
} from '../controllers/paymentController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateMiddleware.js'

const router = express.Router()

router.use(protect)

router.get('/my', authorize('customer'), getMyPayments)
router.post(
  '/pay',
  authorize('customer'),
  [
    body('bookingId').notEmpty().withMessage('Booking ID is required'),
    body('paymentMethod').notEmpty().withMessage('Payment method is required'),
    validateRequest,
  ],
  payForBooking,
)
router.get('/receipt/:bookingId', getBookingReceipt)

export default router
