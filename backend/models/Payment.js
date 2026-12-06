import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    externalPaymentId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      index: true,
    },
    customerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    amountPkr: {
      type: Number,
      required: true,
      min: 0,
    },
    method: {
      type: String,
      enum: ['Sahulat Wallet', 'Raast', 'JazzCash', 'Easypaisa', 'Card', 'Cash on Service'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Successful', 'Failed', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    isFlaggedFraud: {
      type: Boolean,
      default: false,
    },
    paidAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isSeeded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

const Payment = mongoose.model('Payment', paymentSchema)
export default Payment
