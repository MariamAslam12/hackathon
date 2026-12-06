import express from 'express'
import {
  getAdminAnalytics,
  getAdminCustomers,
  getAdminProviders,
  reviewProviderApplication,
  getAdminBookings,
  getAdminPayments,
} from '../controllers/adminController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protect, authorize('admin'))

router.get('/analytics', getAdminAnalytics)
router.get('/customers', getAdminCustomers)
router.get('/providers', getAdminProviders)
router.patch('/providers/:id/verify', reviewProviderApplication)
router.get('/bookings', getAdminBookings)
router.get('/payments', getAdminPayments)

export default router
