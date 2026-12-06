import Booking from '../models/Booking.js'
import BookingHistory from '../models/BookingHistory.js'
import Customer from '../models/Customer.js'
import Provider from '../models/Provider.js'
import Service from '../models/Service.js'
import Payment from '../models/Payment.js'
import Review from '../models/Review.js'
import ProviderAvailability from '../models/ProviderAvailability.js'
import { getNextTrackingNumber } from '../models/Counter.js'
import { createAndEmitNotification, emitBookingUpdate } from '../services/notificationService.js'
import { emitToUser } from '../sockets/socketHandler.js'

const ALLOWED_TRANSITIONS = {
  Requested: {
    Accepted: ['provider', 'admin'],
    Cancelled: ['customer', 'provider', 'admin'],
  },
  Accepted: {
    'On the way': ['provider', 'admin'],
    Cancelled: ['customer', 'provider', 'admin'],
  },
  'On the way': {
    'In Progress': ['provider', 'admin'],
    Cancelled: ['provider', 'admin'],
  },
  'In Progress': {
    Completed: ['provider', 'admin'],
    Cancelled: ['admin'],
  },
  Completed: {},
  Cancelled: {},
  'No-show': {},
}

const getIdStr = (val) => {
  if (!val) return ''
  if (typeof val === 'string') return val
  if (val._id) return val._id.toString()
  return val.toString()
}

const isBookingOwner = async (booking, user) => {
  if (user.role === 'admin') return true
  const userIdStr = user._id.toString()

  if (user.role === 'customer') {
    if (getIdStr(booking.customerUser) === userIdStr) return true
    if (getIdStr(booking.customer?.user) === userIdStr) return true
    const cust = await Customer.findOne({ user: user._id }, '_id').lean()
    return Boolean(cust && getIdStr(booking.customer) === cust._id.toString())
  }

  if (user.role === 'provider') {
    if (getIdStr(booking.providerUser) === userIdStr) return true
    if (getIdStr(booking.provider?.user) === userIdStr) return true
    const prov = await Provider.findOne({ user: user._id }, '_id').lean()
    return Boolean(prov && getIdStr(booking.provider) === prov._id.toString())
  }

  return false
}

const sanitizeBookingProvider = (booking) => ({
  ...booking,
  provider: booking.provider
    ? {
        ...booking.provider,
        verified:
          booking.provider.verificationStatus === 'Verified' && booking.provider.verified === true,
      }
    : null,
})

/**
 * POST /api/bookings
 * Customer creates a new booking with verified provider & service match enforcement.
 */
export const createBooking = async (req, res, next) => {
  try {
    const {
      serviceId,
      providerId,
      scheduledDate,
      scheduledTime = '11:00',
      area,
      address,
      problemDescription,
      paymentMethod = 'Sahulat Wallet',
      quotedPricePkr,
    } = req.body

    const customer = await Customer.findOne({ user: req.user._id })
    if (!customer) {
      return res.status(404).json({ message: 'Customer profile not found' })
    }

    const service =
      (await Service.findById(serviceId).catch(() => null)) ||
      (await Service.findOne({ externalServiceId: serviceId }))
    if (!service) {
      return res.status(404).json({ message: 'Selected service not found' })
    }

    const provider =
      (await Provider.findById(providerId).catch(() => null)) ||
      (await Provider.findOne({ externalProviderId: providerId }))
    if (!provider) {
      return res.status(404).json({ message: 'Selected provider not found' })
    }

    // Enforce provider verification before allowing a booking
    if (provider.verified !== true || provider.verificationStatus !== 'Verified') {
      return res.status(403).json({
        message: 'Selected provider is not verified yet and cannot accept bookings',
      })
    }

    // Enforce that the selected provider offers the selected service
    if (!provider.service || provider.service.toString() !== service._id.toString()) {
      return res.status(400).json({
        message: 'Selected provider does not offer the chosen service',
      })
    }

    // Slot conflict check if provider has an availability slot for that date & time
    const existingSlot = await ProviderAvailability.findOne({
      provider: provider._id,
      date: scheduledDate,
      slot: scheduledTime,
    })
    if (existingSlot && existingSlot.isBooked) {
      return res.status(409).json({ message: 'Selected time slot is already booked for this provider' })
    }

    // Validate quoted price stays within bounds of the service
    const basePrice = Math.round((service.minPricePkr + service.maxPricePkr) / 2)
    let finalPrice = basePrice
    if (quotedPricePkr !== undefined && quotedPricePkr !== null) {
      const parsed = Number(quotedPricePkr)
      if (!Number.isNaN(parsed) && parsed >= service.minPricePkr && parsed <= service.maxPricePkr) {
        finalPrice = parsed
      }
    }

    const trackingNumber = await getNextTrackingNumber()

    const booking = await Booking.create({
      trackingNumber,
      customer: customer._id,
      customerUser: req.user._id,
      provider: provider._id,
      providerUser: provider.user || undefined,
      service: service._id,
      area: area || customer.area || 'Gulshan-e-Iqbal',
      city: customer.city || 'Karachi',
      address: address || customer.address || `${area || customer.area}, Karachi`,
      problemDescription: problemDescription || `${service.serviceName} booking`,
      scheduledDate,
      scheduledTime,
      scheduledFor: new Date(`${scheduledDate}T${scheduledTime}:00`),
      status: 'Requested',
      quotedPricePkr: finalPrice,
      paymentMethod,
      paymentStatus: 'Pending',
      channel: 'Web',
      isSeeded: false,
    })

    if (existingSlot) {
      existingSlot.isBooked = true
      existingSlot.booking = booking._id
      await existingSlot.save()
    }

    const historyEntry = await BookingHistory.create({
      booking: booking._id,
      trackingNumber: booking.trackingNumber,
      previousStatus: null,
      newStatus: 'Requested',
      changedBy: req.user._id,
      changedByRole: 'customer',
      note: 'Booking created by customer.',
    })

    const populated = await Booking.findById(booking._id)
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .populate('provider', 'fullName ratingAvg verified verificationStatus category areasServed')
      .populate('customer', 'fullName area phone')
      .lean()

    const safePopulated = sanitizeBookingProvider(populated)

    // Notify provider in real-time and persist in MongoDB
    if (provider.user) {
      await createAndEmitNotification({
        recipientId: provider.user,
        role: 'provider',
        title: 'New Booking Request',
        message: `${customer.fullName} requested ${service.serviceName} (${booking.trackingNumber}) in ${booking.area}.`,
        type: 'booking_created',
        bookingId: booking._id,
        trackingNumber: booking.trackingNumber,
      })
      emitToUser(provider.user, 'booking:new', safePopulated)
    }

    return res.status(201).json({
      message: 'Booking created successfully',
      booking: safePopulated,
      history: [historyEntry],
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/bookings
 * Lists bookings belonging to the authenticated customer or provider (or all for admin).
 */
export const getMyBookings = async (req, res, next) => {
  try {
    const { status, search, limit = 100 } = req.query
    const filter = {}
    let providerMeta = null

    if (req.user.role === 'customer') {
      const cust = await Customer.findOne({ user: req.user._id }, '_id').lean()
      if (!cust) return res.json({ bookings: [] })
      filter.$or = [{ customerUser: req.user._id }, { customer: cust._id }]
    } else if (req.user.role === 'provider') {
      const prov = await Provider.findOne({ user: req.user._id }).lean()
      if (!prov) return res.json({ bookings: [], providerVerified: false })

      const isVerified = prov.verified === true && prov.verificationStatus === 'Verified'
      providerMeta = {
        providerId: prov._id,
        providerVerified: isVerified,
        verificationStatus: prov.verificationStatus,
      }

      // Pending or Rejected providers must not receive or accept incoming bookings
      if (!isVerified) {
        return res.json({
          bookings: [],
          ...providerMeta,
        })
      }

      filter.provider = prov._id
    }

    if (status && status !== 'All') {
      filter.status = status
    }
    if (search) {
      filter.trackingNumber = { $regex: new RegExp(search.trim(), 'i') }
    }

    const bookings = await Booking.find(filter)
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .populate('provider', 'fullName ratingAvg verified verificationStatus areasServed')
      .populate('customer', 'fullName area phone')
      .sort({ isSeeded: 1, bookedAt: -1, createdAt: -1 })
      .limit(Math.min(200, Number(limit) || 100))
      .lean()

    return res.json({
      bookings: bookings.map(sanitizeBookingProvider),
      ...(providerMeta || {}),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/bookings/:id
 * Returns booking details + immutable status history after ownership check.
 */
export const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('service', 'serviceName category minPricePkr maxPricePkr description')
      .populate('provider', 'fullName ratingAvg verified verificationStatus areasServed yearsExperience user')
      .populate('customer', 'fullName area phone address user')
      .lean()

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    const authorized = await isBookingOwner(booking, req.user)
    if (!authorized) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this booking' })
    }

    const [history, payment, review] = await Promise.all([
      BookingHistory.find({ booking: booking._id }).sort({ createdAt: 1 }).lean(),
      Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 }).lean(),
      Review.findOne({ booking: booking._id }).lean(),
    ])

    return res.json({
      booking: sanitizeBookingProvider(booking),
      history,
      payment,
      review,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/bookings/track/:trackingNumber
 * Public limited tracking endpoint (no PII exposed).
 */
export const trackBookingPublic = async (req, res, next) => {
  try {
    const trackingNumber = req.params.trackingNumber.trim().toUpperCase()
    const booking = await Booking.findOne({ trackingNumber })
      .populate('service', 'serviceName category')
      .populate('provider', 'fullName verified verificationStatus')
      .lean()

    if (!booking) {
      return res.status(404).json({ message: 'No booking found with that tracking number' })
    }

    const history = await BookingHistory.find({ booking: booking._id })
      .select('previousStatus newStatus note createdAt')
      .sort({ createdAt: 1 })
      .lean()

    return res.json({
      trackingNumber: booking.trackingNumber,
      status: booking.status,
      serviceName: booking.service?.serviceName,
      category: booking.service?.category,
      area: booking.area,
      scheduledDate: booking.scheduledDate,
      scheduledTime: booking.scheduledTime,
      providerName: booking.provider?.fullName,
      providerVerified:
        booking.provider?.verificationStatus === 'Verified' && booking.provider?.verified === true,
      history,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/bookings/:id/status
 * Enforces allowed transitions, role permissions, ownership, immutable history, and real-time notifications.
 */
export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status: newStatus, note = '' } = req.body
    const booking = await Booking.findById(req.params.id)
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .populate('provider', 'fullName ratingAvg verified verificationStatus areasServed user')
      .populate('customer', 'fullName area phone user')

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    if (req.user.role === 'provider') {
      const prov = await Provider.findOne({ user: req.user._id }).lean()
      if (!prov || prov.verified !== true || prov.verificationStatus !== 'Verified') {
        return res.status(403).json({
          message:
            'Your provider account is not verified. Only verified providers can accept or update bookings.',
        })
      }
      if (getIdStr(booking.provider) !== prov._id.toString()) {
        return res.status(403).json({
          message: 'Forbidden: this booking is assigned to a different provider',
        })
      }
    }

    const authorized = await isBookingOwner(booking, req.user)
    if (!authorized) {
      return res.status(403).json({ message: 'Forbidden: you cannot update this booking' })
    }

    const currentStatus = booking.status
    if (currentStatus === newStatus) {
      return res.status(400).json({ message: `Booking is already in ${newStatus} status` })
    }

    const allowedForCurrent = ALLOWED_TRANSITIONS[currentStatus] || {}
    const allowedRoles = allowedForCurrent[newStatus]

    if (!allowedRoles) {
      return res.status(400).json({
        message: `Invalid status transition from "${currentStatus}" to "${newStatus}"`,
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role "${req.user.role}" is not permitted to transition booking to "${newStatus}"`,
      })
    }

    booking.status = newStatus
    await booking.save()

    // Release reserved availability slot if cancelled
    if (newStatus === 'Cancelled') {
      await ProviderAvailability.findOneAndUpdate(
        { booking: booking._id },
        { isBooked: false, $unset: { booking: 1 } },
      )
    }

    const historyEntry = await BookingHistory.create({
      booking: booking._id,
      trackingNumber: booking.trackingNumber,
      previousStatus: currentStatus,
      newStatus,
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note: note || `Status updated from ${currentStatus} to ${newStatus}.`,
    })

    const safeUpdated = sanitizeBookingProvider(booking.toObject())

    // Emit live tracking update to customer, provider, and booking room
    emitBookingUpdate({ booking: safeUpdated, historyEntry })

    // Persist notifications in MongoDB and emit in real-time
    const customerRecipient = booking.customerUser || booking.customer?.user
    const providerRecipient = booking.providerUser || booking.provider?.user

    if (customerRecipient && req.user._id.toString() !== getIdStr(customerRecipient)) {
      await createAndEmitNotification({
        recipientId: customerRecipient,
        role: 'customer',
        title: `Booking ${newStatus}`,
        message: `Your booking ${booking.trackingNumber} (${booking.service?.serviceName || 'Service'}) is now "${newStatus}".`,
        type: 'booking_status',
        bookingId: booking._id,
        trackingNumber: booking.trackingNumber,
      })
    }

    if (providerRecipient && req.user._id.toString() !== getIdStr(providerRecipient)) {
      await createAndEmitNotification({
        recipientId: providerRecipient,
        role: 'provider',
        title: `Booking ${newStatus}`,
        message: `Booking ${booking.trackingNumber} was marked "${newStatus}" by ${req.user.role}.`,
        type: 'booking_status',
        bookingId: booking._id,
        trackingNumber: booking.trackingNumber,
      })
    }

    const fullHistory = await BookingHistory.find({ booking: booking._id }).sort({ createdAt: 1 }).lean()

    return res.json({
      message: `Booking status updated to ${newStatus}`,
      booking: safeUpdated,
      history: fullHistory,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/bookings/:id/review
 */
export const createBookingReview = async (req, res, next) => {
  try {
    const { rating, comment = '' } = req.body
    const booking = await Booking.findById(req.params.id)
    if (!booking) return res.status(404).json({ message: 'Booking not found' })

    const authorized = await isBookingOwner(booking, req.user)
    if (!authorized || req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Only the booking customer can leave a review' })
    }

    if (booking.status !== 'Completed') {
      return res.status(400).json({ message: 'You can only review completed bookings' })
    }

    const existing = await Review.findOne({ booking: booking._id })
    if (existing) {
      return res.status(409).json({ message: 'You have already reviewed this booking' })
    }

    const review = await Review.create({
      booking: booking._id,
      customer: booking.customer,
      provider: booking.provider,
      service: booking.service,
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: comment.trim(),
      reviewedAt: new Date(),
    })

    // Recompute provider average rating
    const stats = await Review.aggregate([
      { $match: { provider: booking.provider } },
      { $group: { _id: '$provider', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ])
    if (stats.length > 0) {
      await Provider.findByIdAndUpdate(booking.provider, {
        ratingAvg: Math.round(stats[0].avg * 100) / 100,
        totalReviews: stats[0].count,
      })
    }

    return res.status(201).json({ message: 'Review submitted', review })
  } catch (error) {
    return next(error)
  }
}
