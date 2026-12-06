import mongoose from 'mongoose'

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    balancePkr: {
      type: Number,
      default: 0,
      min: [0, 'Wallet balance cannot be negative'],
    },
    currency: {
      type: String,
      default: 'PKR',
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

const Wallet = mongoose.model('Wallet', walletSchema)
export default Wallet
