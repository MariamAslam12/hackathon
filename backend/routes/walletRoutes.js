import express from 'express'
import { getMyWallet, addDemoFunds } from '../controllers/walletController.js'
import { protect, authorize } from '../middleware/authMiddleware.js'

const router = express.Router()

router.use(protect, authorize('customer'))

router.get('/', getMyWallet)
router.post('/add-funds', addDemoFunds)

export default router
