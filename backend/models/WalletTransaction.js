import mongoose from 'mongoose'

const walletTransactionSchema = new mongoose.Schema(
  {
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wallet',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['credit', 'debit', 'refund'],
      required: true,
    },
    amountPkr: {
      type: Number,
      required: true,
      min: 1,
    },
    balanceAfterPkr: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    referenceId: {
      type: String,
      trim: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

const WalletTransaction = mongoose.model('WalletTransaction', walletTransactionSchema)
export default WalletTransaction
