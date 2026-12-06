import express from 'express'
import {
  getProviders,
  getProviderById,
  getMyProviderProfile,
  updateProviderApplication,
  uploadProviderDocuments,
  getProtectedDocument,
  getMyAvailability,
  addAvailabilitySlot,
  deleteAvailabilitySlot,
  getMyEarnings,
} from '../controllers/providerController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'
import { uploadDocuments } from '../config/upload.js'

const router = express.Router()

// Provider private routes (placed before :id param route)
router.get('/me/profile', protect, authorize('provider'), getMyProviderProfile)
router.put('/me/application', protect, authorize('provider'), updateProviderApplication)
router.post(
  '/me/documents',
  protect,
  authorize('provider'),
  uploadDocuments.array('documents', 5),
  uploadProviderDocuments,
)
router.get('/me/availability', protect, authorize('provider'), getMyAvailability)
router.post('/me/availability', protect, authorize('provider'), addAvailabilitySlot)
router.delete('/me/availability/:slotId', protect, authorize('provider'), deleteAvailabilitySlot)
router.get('/me/earnings', protect, authorize('provider'), getMyEarnings)

// Protected document download/view (admin or owning provider only)
router.get('/:providerId/documents/:docId', protect, getProtectedDocument)

// Public marketplace routes (documents excluded)
router.get('/', getProviders)
router.get('/:id', getProviderById)

export default router
