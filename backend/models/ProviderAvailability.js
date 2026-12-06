import mongoose from 'mongoose'

const providerAvailabilitySchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
      index: true,
    },
    externalProviderId: {
      type: String,
      trim: true,
    },
    date: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slot: {
      type: String,
      required: true,
      trim: true,
    },
    isBooked: {
      type: Boolean,
      default: false,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
    },
  },
  { timestamps: true },
)

providerAvailabilitySchema.index({ provider: 1, date: 1, slot: 1 }, { unique: true })

const ProviderAvailability = mongoose.model('ProviderAvailability', providerAvailabilitySchema)
export default ProviderAvailability
