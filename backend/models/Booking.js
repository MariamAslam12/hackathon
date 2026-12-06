import mongoose from 'mongoose'

export const BOOKING_STATUSES = [
  'Requested',
  'Accepted',
  'On the way',
  'In Progress',
  'Completed',
  'Cancelled',
  'No-show',
]

export const PAYMENT_METHODS = [
  'Sahulat Wallet',
  'Raast',
  'JazzCash',
  'Easypaisa',
  'Card',
  'Cash on Service',
]

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    externalBookingId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    customerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
      index: true,
    },
    providerUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    area: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    city: {
      type: String,
      trim: true,
      default: 'Karachi',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    problemDescription: {
      type: String,
      trim: true,
      default: '',
    },
    scheduledDate: {
      type: String,
      required: true,
    },
    scheduledTime: {
      type: String,
      default: '11:00',
    },
    scheduledFor: {
      type: Date,
      index: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Requested',
      index: true,
    },
    quotedPricePkr: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Sahulat Wallet',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Successful', 'Failed', 'Refunded'],
      default: 'Pending',
      index: true,
    },
    channel: {
      type: String,
      enum: ['Web', 'App', 'AI Assistant'],
      default: 'Web',
    },
    bookedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true },
)

const Booking = mongoose.model('Booking', bookingSchema)
export default Booking
