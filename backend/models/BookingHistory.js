import mongoose from 'mongoose'

const bookingHistorySchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    trackingNumber: {
      type: String,
      required: true,
      index: true,
    },
    previousStatus: {
      type: String,
      default: null,
    },
    newStatus: {
      type: String,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    changedByRole: {
      type: String,
      enum: ['customer', 'provider', 'admin', 'system'],
      default: 'system',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
)

const preventMutation = function () {
  throw new Error('BookingHistory records are immutable and cannot be modified or deleted.')
}

bookingHistorySchema.pre('updateOne', preventMutation)
bookingHistorySchema.pre('updateMany', preventMutation)
bookingHistorySchema.pre('findOneAndUpdate', preventMutation)
bookingHistorySchema.pre('deleteOne', preventMutation)
bookingHistorySchema.pre('deleteMany', preventMutation)
bookingHistorySchema.pre('findOneAndDelete', preventMutation)

const BookingHistory = mongoose.model('BookingHistory', bookingHistorySchema)
export default BookingHistory
