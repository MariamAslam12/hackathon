import mongoose from 'mongoose'

const customerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      sparse: true,
    },
    externalCustomerId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    gender: {
      type: String,
      enum: ['M', 'F', 'Other'],
      default: 'Other',
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    area: {
      type: String,
      trim: true,
      index: true,
      default: 'Gulshan-e-Iqbal',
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
    preferredLanguage: {
      type: String,
      default: 'English',
    },
    signupDate: {
      type: Date,
      default: Date.now,
    },
    isSeeded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

const Customer = mongoose.model('Customer', customerSchema)
export default Customer
