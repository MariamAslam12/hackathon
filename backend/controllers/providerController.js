import fs from 'fs'
import Provider from '../models/Provider.js'
import Service from '../models/Service.js'
import Booking from '../models/Booking.js'
import Payment from '../models/Payment.js'
import Review from '../models/Review.js'
import ProviderAvailability from '../models/ProviderAvailability.js'
import Notification from '../models/Notification.js'
import User from '../models/User.js'
import {
  storePrivateDocument,
  resolveLocalDocumentPath,
  getSignedCloudinaryUrl,
} from '../services/storageService.js'

/**
 * GET /api/providers
 * Public listing of providers (never exposes private identity documents).
 */
export const getProviders = async (req, res, next) => {
  try {
    const { serviceId, category, area, verifiedOnly, search, limit = 50 } = req.query
    const filter = {}

    if (serviceId) {
      const svc =
        (await Service.findById(serviceId).lean().catch(() => null)) ||
        (await Service.findOne({ externalServiceId: serviceId }).lean())
      if (svc) {
        filter.service = svc._id
      }
    }
    if (category && category !== 'All') {
      filter.category = { $regex: new RegExp(`^${category}$`, 'i') }
    }
    if (area && area !== 'All') {
      filter.areasServed = { $in: [new RegExp(`^${area}$`, 'i')] }
    }
    if (verifiedOnly === 'true') {
      filter.verified = true
      filter.verificationStatus = 'Verified'
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i')
      filter.$or = [{ fullName: regex }, { serviceName: regex }, { category: regex }]
    }

    const providers = await Provider.find(filter)
      .select('-documents')
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .sort({ verified: -1, ratingAvg: -1 })
      .limit(Math.min(200, Number(limit) || 50))
      .lean()

    // Ensure verified flag matches verificationStatus and prioritize verified providers with active user accounts
    const safeProviders = providers
      .map((p) => {
        const hasUserAccount = Boolean(p.user)
        const { user: _ignoredUser, ...rest } = p
        return {
          ...rest,
          verified: p.verificationStatus === 'Verified' && p.verified === true,
          hasUserAccount,
        }
      })
      .sort((a, b) => {
        if (a.verified !== b.verified) return a.verified ? -1 : 1
        if (a.hasUserAccount !== b.hasUserAccount) return a.hasUserAccount ? -1 : 1
        return (b.ratingAvg || 0) - (a.ratingAvg || 0)
      })

    return res.json({ providers: safeProviders })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/providers/:id
 * Public provider profile, availability slots, and reviews.
 */
export const getProviderById = async (req, res, next) => {
  try {
    const { id } = req.params
    const provider =
      (await Provider.findById(id)
        .select('-documents')
        .populate('service', 'serviceName category minPricePkr maxPricePkr')
        .lean()
        .catch(() => null)) ||
      (await Provider.findOne({ externalProviderId: id })
        .select('-documents')
        .populate('service', 'serviceName category minPricePkr maxPricePkr')
        .lean())

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' })
    }

    const today = new Date().toISOString().slice(0, 10)
    const availability = await ProviderAvailability.find({
      provider: provider._id,
      isBooked: false,
      date: { $gte: today },
    })
      .sort({ date: 1, slot: 1 })
      .limit(30)
      .lean()

    const reviews = await Review.find({ provider: provider._id })
      .populate('customer', 'fullName area')
      .sort({ reviewedAt: -1 })
      .limit(10)
      .lean()

    return res.json({
      provider: {
        ...provider,
        verified: provider.verificationStatus === 'Verified' && provider.verified === true,
      },
      availability,
      reviews,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/providers/me/profile
 */
export const getMyProviderProfile = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id })
      .select('+documents')
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .lean()

    if (!provider) {
      return res.status(404).json({ message: 'Provider profile not found' })
    }

    return res.json({ provider })
  } catch (error) {
    return next(error)
  }
}

/**
 * PUT /api/providers/me/application
 */
export const updateProviderApplication = async (req, res, next) => {
  try {
    const { serviceId, areasServed, yearsExperience, bio, gender, isAvailable } = req.body
    const provider = await Provider.findOne({ user: req.user._id }).select('+documents')

    if (!provider) {
      return res.status(404).json({ message: 'Provider profile not found' })
    }

    if (serviceId) {
      const svc =
        (await Service.findById(serviceId).catch(() => null)) ||
        (await Service.findOne({ externalServiceId: serviceId }))
      if (!svc) {
        return res.status(400).json({ message: 'Invalid service selected' })
      }
      provider.service = svc._id
      provider.externalServiceId = svc.externalServiceId
      provider.category = svc.category
      provider.serviceName = svc.serviceName
    }

    if (areasServed !== undefined) {
      const parsedAreas = Array.isArray(areasServed)
        ? areasServed.map((a) => String(a).trim()).filter(Boolean)
        : String(areasServed)
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean)
      if (parsedAreas.length > 0) {
        provider.areasServed = parsedAreas
      }
    }

    if (yearsExperience !== undefined) {
      provider.yearsExperience = Math.max(0, Number(yearsExperience) || 0)
    }
    if (bio !== undefined) provider.bio = String(bio).trim()
    if (gender && ['M', 'F', 'Other'].includes(gender)) provider.gender = gender
    if (isAvailable !== undefined) provider.isAvailable = Boolean(isAvailable)

    await provider.save()

    return res.json({
      message: 'Provider application details updated',
      provider,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/providers/me/documents
 * Uploads CNIC or certificate documents using Multer (and Cloudinary when configured).
 */
export const uploadProviderDocuments = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).select('+documents')
    if (!provider) {
      return res.status(404).json({ message: 'Provider profile not found' })
    }

    const files = req.files || []
    if (files.length === 0) {
      return res.status(400).json({ message: 'Please attach at least one document file (JPG, PNG, WEBP, or PDF)' })
    }

    const docType = ['cnic_front', 'cnic_back', 'certificate', 'other'].includes(req.body.docType)
      ? req.body.docType
      : 'cnic_front'

    const uploadedDocs = []
    for (const file of files) {
      const stored = await storePrivateDocument(file)
      const entry = {
        docType,
        originalName: file.originalname,
        filename: file.filename,
        storageType: stored.storageType,
        filePath: stored.filePath,
        cloudinaryPublicId: stored.cloudinaryPublicId,
        mimeType: file.mimetype,
        size: file.size,
        uploadedAt: new Date(),
      }
      provider.documents.push(entry)
      uploadedDocs.push(entry)
    }

    // Resubmit for review if previously rejected
    if (provider.verificationStatus === 'Rejected') {
      provider.verificationStatus = 'Pending'
      provider.rejectionReason = ''
    }
    // Never auto-verify on document upload
    provider.verified = provider.verificationStatus === 'Verified'

    await provider.save()

    // Notify admins about new verification document upload
    const admins = await User.find({ role: 'admin', isActive: true }, '_id').lean()
    if (admins.length > 0) {
      await Notification.insertMany(
        admins.map((admin) => ({
          recipient: admin._id,
          role: 'admin',
          title: 'Verification Document Uploaded',
          message: `${provider.fullName} uploaded ${uploadedDocs.length} verification document(s).`,
          type: 'verification',
        })),
      )
    }

    return res.status(201).json({
      message: 'Documents uploaded securely for verification review',
      documents: provider.documents,
      verificationStatus: provider.verificationStatus,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/providers/:providerId/documents/:docId
 * Authorized access only: owning provider or admin. Never public.
 */
export const getProtectedDocument = async (req, res, next) => {
  try {
    const { providerId, docId } = req.params
    const provider = await Provider.findById(providerId).select('+documents')

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' })
    }

    const isAdmin = req.user.role === 'admin'
    const isOwner = provider.user && provider.user.toString() === req.user._id.toString()

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: you cannot access private identity documents' })
    }

    const doc = provider.documents.id(docId)
    if (!doc) {
      return res.status(404).json({ message: 'Document not found' })
    }

    if (doc.storageType === 'cloudinary' && doc.cloudinaryPublicId) {
      const signedUrl = getSignedCloudinaryUrl(doc.cloudinaryPublicId)
      return res.redirect(signedUrl)
    }

    const fullPath = resolveLocalDocumentPath(doc.filePath)
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'Stored document file missing on server' })
    }

    res.setHeader('Content-Type', doc.mimeType)
    res.setHeader('Content-Disposition', `inline; filename="${doc.originalName}"`)
    return fs.createReadStream(fullPath).pipe(res)
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/providers/me/availability
 */
export const getMyAvailability = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).lean()
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' })

    const slots = await ProviderAvailability.find({ provider: provider._id })
      .sort({ date: 1, slot: 1 })
      .lean()

    return res.json({ slots })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/providers/me/availability
 */
export const addAvailabilitySlot = async (req, res, next) => {
  try {
    const { date, slot } = req.body
    if (!date || !slot) {
      return res.status(400).json({ message: 'Date (YYYY-MM-DD) and time slot (HH:mm) are required' })
    }

    const provider = await Provider.findOne({ user: req.user._id }).lean()
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' })

    const existing = await ProviderAvailability.findOne({
      provider: provider._id,
      date: date.trim(),
      slot: slot.trim(),
    })
    if (existing) {
      return res.status(409).json({ message: 'This availability slot already exists' })
    }

    const created = await ProviderAvailability.create({
      provider: provider._id,
      externalProviderId: provider.externalProviderId,
      date: date.trim(),
      slot: slot.trim(),
      isBooked: false,
    })

    return res.status(201).json({ message: 'Availability slot added', slot: created })
  } catch (error) {
    return next(error)
  }
}

/**
 * DELETE /api/providers/me/availability/:slotId
 */
export const deleteAvailabilitySlot = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).lean()
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' })

    const slot = await ProviderAvailability.findOne({
      _id: req.params.slotId,
      provider: provider._id,
    })
    if (!slot) {
      return res.status(404).json({ message: 'Availability slot not found' })
    }
    if (slot.isBooked) {
      return res.status(400).json({ message: 'Cannot remove a slot that already has an active booking' })
    }

    await slot.deleteOne()
    return res.json({ message: 'Slot removed' })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/providers/me/earnings
 */
export const getMyEarnings = async (req, res, next) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id }).lean()
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' })

    if (provider.verified !== true || provider.verificationStatus !== 'Verified') {
      return res.json({
        totalJobs: 0,
        completedJobs: 0,
        activeJobs: 0,
        pendingRequests: 0,
        totalEarnedPkr: 0,
        settledPkr: 0,
        recentCompleted: [],
      })
    }

    const bookings = await Booking.find({ provider: provider._id })
      .populate('service', 'serviceName category')
      .populate('customer', 'fullName area')
      .sort({ bookedAt: -1 })
      .limit(100)
      .lean()

    const completedBookings = bookings.filter((b) => b.status === 'Completed')
    const totalEarnedPkr = completedBookings.reduce((sum, b) => sum + (b.quotedPricePkr || 0), 0)

    const bookingIds = completedBookings.map((b) => b._id)
    const paidPayments = await Payment.find({
      booking: { $in: bookingIds },
      status: 'Successful',
    }).lean()

    const settledPkr = paidPayments.reduce((sum, p) => sum + (p.amountPkr || 0), 0)

    return res.json({
      totalJobs: bookings.length,
      completedJobs: completedBookings.length,
      activeJobs: bookings.filter((b) => ['Accepted', 'On the way', 'In Progress'].includes(b.status)).length,
      pendingRequests: bookings.filter((b) => b.status === 'Requested').length,
      totalEarnedPkr,
      settledPkr,
      recentCompleted: completedBookings.slice(0, 10),
    })
  } catch (error) {
    return next(error)
  }
}
