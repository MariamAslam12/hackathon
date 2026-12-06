import mongoose from 'mongoose'

const documentSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      enum: ['cnic_front', 'cnic_back', 'certificate', 'other'],
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    storageType: {
      type: String,
      enum: ['local', 'cloudinary'],
      default: 'local',
    },
    filePath: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
)

const providerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      sparse: true,
    },
    externalProviderId: {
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
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      index: true,
    },
    externalServiceId: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      trim: true,
      index: true,
    },
    serviceName: {
      type: String,
      trim: true,
    },
    areasServed: {
      type: [String],
      default: [],
      index: true,
    },
    ratingAvg: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    yearsExperience: {
      type: Number,
      default: 1,
      min: 0,
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    verified: {
      type: Boolean,
      default: false,
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    documents: {
      type: [documentSchema],
      default: [],
      select: false,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    joinedDate: {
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

const Provider = mongoose.model('Provider', providerSchema)
export default Provider
