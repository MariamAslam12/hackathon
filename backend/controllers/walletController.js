import Wallet from '../models/Wallet.js'
import WalletTransaction from '../models/WalletTransaction.js'

const ensureWallet = async (userId) => {
  let wallet = await Wallet.findOne({ user: userId })
  if (!wallet) {
    wallet = await Wallet.create({ user: userId, balancePkr: 0, isSimulated: true })
  }
  return wallet
}

/**
 * GET /api/wallet
 */
export const getMyWallet = async (req, res, next) => {
  try {
    const wallet = await ensureWallet(req.user._id)
    const transactions = await WalletTransaction.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()

    return res.json({
      wallet,
      transactions,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/wallet/add-funds
 * Adds simulated demo funds with idempotency support.
 */
export const addDemoFunds = async (req, res, next) => {
  try {
    const amountPkr = Number(req.body.amountPkr)
    const idempotencyKey =
      req.headers['idempotency-key'] || req.body.idempotencyKey || undefined

    if (Number.isNaN(amountPkr) || amountPkr < 100 || amountPkr > 100000) {
      return res.status(400).json({ message: 'Demo top-up must be between Rs. 100 and Rs. 100,000' })
    }

    if (idempotencyKey) {
      const existingTx = await WalletTransaction.findOne({ idempotencyKey }).lean()
      if (existingTx) {
        const currentWallet = await ensureWallet(req.user._id)
        return res.status(200).json({
          message: 'Idempotent replay: funds already added',
          idempotentReplay: true,
          wallet: currentWallet,
          transaction: existingTx,
        })
      }
    }

    const wallet = await ensureWallet(req.user._id)
    const updatedWallet = await Wallet.findOneAndUpdate(
      { _id: wallet._id, user: req.user._id },
      { $inc: { balancePkr: amountPkr } },
      { returnDocument: 'after' },
    )

    const tx = await WalletTransaction.create({
      wallet: updatedWallet._id,
      user: req.user._id,
      type: 'credit',
      amountPkr,
      balanceAfterPkr: updatedWallet.balancePkr,
      description: 'Simulated Demo Funds Added to Sahulat Wallet',
      referenceId: `TOPUP-${Date.now()}`,
      idempotencyKey,
      isSimulated: true,
    })

    return res.status(201).json({
      message: `Rs. ${amountPkr.toLocaleString()} demo funds added to Sahulat Wallet`,
      wallet: updatedWallet,
      transaction: tx,
    })
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.idempotencyKey) {
      const existingTx = await WalletTransaction.findOne({
        idempotencyKey: req.headers['idempotency-key'] || req.body.idempotencyKey,
      }).lean()
      const currentWallet = await ensureWallet(req.user._id)
      return res.status(200).json({
        message: 'Idempotent replay: funds already added',
        idempotentReplay: true,
        wallet: currentWallet,
        transaction: existingTx,
      })
    }
    return next(error)
  }
}
