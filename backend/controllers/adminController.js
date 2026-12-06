import Customer from '../models/Customer.js'
import Provider from '../models/Provider.js'
import Booking from '../models/Booking.js'
import Payment from '../models/Payment.js'
import Service from '../models/Service.js'
import { createAndEmitNotification } from '../services/notificationService.js'

/**
 * GET /api/admin/analytics
 * Computes real aggregations directly from MongoDB collections.
 */
export const getAdminAnalytics = async (req, res, next) => {
  try {
    const [
      totalCustomers,
      totalProviders,
      verifiedProviders,
      pendingApplications,
      totalBookings,
      completedBookings,
      cancelledBookings,
      liveBookingsCount,
      seededBookingsCount,
      revenueAgg,
      bookingsByStatus,
      bookingsByArea,
      bookingsByCategory,
      monthlyRevenue,
      recentBookings,
    ] = await Promise.all([
      Customer.countDocuments(),
      Provider.countDocuments(),
      Provider.countDocuments({ verified: true, verificationStatus: 'Verified' }),
      Provider.countDocuments({ verificationStatus: 'Pending' }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'Completed' }),
      Booking.countDocuments({ status: 'Cancelled' }),
      Booking.countDocuments({ isSeeded: false }),
      Booking.countDocuments({ isSeeded: true }),
      Payment.aggregate([
        { $match: { status: 'Successful' } },
        { $group: { _id: null, total: { $sum: '$amountPkr' }, count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Booking.aggregate([
        { $group: { _id: '$area', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 12 },
      ]),
      Booking.aggregate([
        {
          $lookup: {
            from: 'services',
            localField: 'service',
            foreignField: '_id',
            as: 'svc',
          },
        },
        { $unwind: '$svc' },
        { $group: { _id: '$svc.category', count: { $sum: 1 }, revenue: { $sum: '$quotedPricePkr' } } },
        { $sort: { count: -1 } },
      ]),
      Payment.aggregate([
        { $match: { status: 'Successful' } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
            revenuePkr: { $sum: '$amountPkr' },
            transactions: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 24 },
      ]),
      Booking.find()
        .populate('service', 'serviceName category')
        .populate('provider', 'fullName verified')
        .populate('customer', 'fullName area')
        .sort({ createdAt: -1, bookedAt: -1 })
        .limit(10)
        .lean(),
    ])

    return res.json({
      overview: {
        totalCustomers,
        totalProviders,
        verifiedProviders,
        pendingApplications,
        totalBookings,
        completedBookings,
        cancelledBookings,
        simulatedRevenuePkr: revenueAgg[0]?.total || 0,
        successfulPaymentsCount: revenueAgg[0]?.count || 0,
        liveBookingsCount,
        seededBookingsCount,
      },
      charts: {
        bookingsByStatus: bookingsByStatus.map((item) => ({ status: item._id, count: item.count })),
        bookingsByCategory: bookingsByCategory.map((item) => ({
          category: item._id,
          count: item.count,
          revenuePkr: item.revenue,
        })),
        bookingsByArea: bookingsByArea.map((item) => ({ area: item._id, count: item.count })),
        monthlyRevenue: monthlyRevenue.map((item) => ({
          month: item._id,
          revenuePkr: item.revenuePkr,
          transactions: item.transactions,
        })),
      },
      recentBookings,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/admin/customers
 */
export const getAdminCustomers = async (req, res, next) => {
  try {
    const { search, area, page = 1, limit = 25 } = req.query
    const filter = {}
    if (area && area !== 'All') filter.area = area
    if (search) {
      const regex = new RegExp(search.trim(), 'i')
      filter.$or = [{ fullName: regex }, { email: regex }, { externalCustomerId: regex }, { phone: regex }]
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit)
    const [customers, total] = await Promise.all([
      Customer.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      Customer.countDocuments(filter),
    ])

    return res.json({ customers, total, page: Number(page) })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/admin/providers
 */
export const getAdminProviders = async (req, res, next) => {
  try {
    const { status = 'All', search, page = 1, limit = 30 } = req.query
    const filter = {}
    if (status && status !== 'All') {
      filter.verificationStatus = status
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i')
      filter.$or = [{ fullName: regex }, { serviceName: regex }, { category: regex }, { externalProviderId: regex }]
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit)
    const [providers, total] = await Promise.all([
      Provider.find(filter)
        .select('+documents')
        .populate('service', 'serviceName category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Provider.countDocuments(filter),
    ])

    return res.json({ providers, total, page: Number(page) })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/admin/providers/:id/verify
 */
export const reviewProviderApplication = async (req, res, next) => {
  try {
    const { action, reason = '' } = req.body
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ message: 'Action must be "approve" or "reject"' })
    }
    if (action === 'reject' && !reason.trim()) {
      return res.status(400).json({ message: 'Please provide a rejection reason' })
    }

    const provider = await Provider.findById(req.params.id).select('+documents')
    if (!provider) {
      return res.status(404).json({ message: 'Provider not found' })
    }

    if (action === 'approve') {
      provider.verificationStatus = 'Verified'
      provider.verified = true
      provider.rejectionReason = ''
    } else {
      provider.verificationStatus = 'Rejected'
      provider.verified = false
      provider.rejectionReason = reason.trim()
    }
    provider.reviewedBy = req.user._id
    provider.reviewedAt = new Date()
    await provider.save()

    if (provider.user) {
      await createAndEmitNotification({
        recipientId: provider.user,
        role: 'provider',
        title: action === 'approve' ? 'Provider Verified!' : 'Verification Rejected',
        message:
          action === 'approve'
            ? 'Congratulations! Your Sahulat provider profile is now Verified.'
            : `Your verification application was rejected: ${provider.rejectionReason}`,
        type: 'verification',
      })
    }

    return res.json({
      message: `Provider ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      provider,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/admin/bookings
 */
export const getAdminBookings = async (req, res, next) => {
  try {
    const { trackingNumber, status, category, area, page = 1, limit = 30 } = req.query
    const filter = {}

    if (trackingNumber) {
      filter.trackingNumber = { $regex: new RegExp(trackingNumber.trim(), 'i') }
    }
    if (status && status !== 'All') filter.status = status
    if (area && area !== 'All') filter.area = area
    if (category && category !== 'All') {
      const svcs = await Service.find({ category }, '_id').lean()
      filter.service = { $in: svcs.map((s) => s._id) }
    }

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit)
    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .populate('service', 'serviceName category')
        .populate('provider', 'fullName verified')
        .populate('customer', 'fullName area')
        .sort({ createdAt: -1, bookedAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Booking.countDocuments(filter),
    ])

    return res.json({ bookings, total, page: Number(page) })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/admin/payments
 */
export const getAdminPayments = async (req, res, next) => {
  try {
    const { status, method, flaggedOnly, page = 1, limit = 30 } = req.query
    const filter = {}

    if (status && status !== 'All') filter.status = status
    if (method && method !== 'All') filter.method = method
    if (flaggedOnly === 'true') filter.isFlaggedFraud = true

    const skip = (Math.max(1, Number(page)) - 1) * Number(limit)
    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate({
          path: 'booking',
          select: 'trackingNumber area status service',
          populate: { path: 'service', select: 'serviceName category' },
        })
        .populate('customer', 'fullName area')
        .sort({ paidAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Payment.countDocuments(filter),
    ])

    return res.json({ payments, total, page: Number(page) })
  } catch (error) {
    return next(error)
  }
}
