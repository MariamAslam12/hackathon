import Service from '../models/Service.js'
import Provider from '../models/Provider.js'
import Review from '../models/Review.js'

/**
 * GET /api/services
 */
export const getServices = async (req, res, next) => {
  try {
    const { category, search, featured, popular } = req.query
    const filter = { isActive: true }

    if (category && category !== 'All') {
      filter.$or = [
        { category: { $regex: new RegExp(`^${category}$`, 'i') } },
        { tags: { $regex: new RegExp(category, 'i') } },
      ]
    }

    if (search) {
      const regex = new RegExp(search.trim(), 'i')
      const searchCond = {
        $or: [{ serviceName: regex }, { category: regex }, { description: regex }, { tags: regex }],
      }
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, searchCond]
        delete filter.$or
      } else {
        Object.assign(filter, searchCond)
      }
    }

    if (featured === 'true') filter.isFeatured = true
    if (popular === 'true') filter.isPopular = true

    const services = await Service.find(filter).sort({ isFeatured: -1, serviceName: 1 }).lean()

    // Attach verified provider counts per service
    const counts = await Provider.aggregate([
      { $match: { verified: true, verificationStatus: 'Verified' } },
      { $group: { _id: '$service', verifiedCount: { $sum: 1 } } },
    ])
    const countMap = new Map(counts.map((c) => [String(c._id), c.verifiedCount]))

    const enriched = services.map((s) => ({
      ...s,
      verifiedProviderCount: countMap.get(String(s._id)) || 0,
    }))

    const categories = await Service.distinct('category', { isActive: true })

    return res.json({
      services: enriched,
      categories: ['All', ...categories.sort()],
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/services/:id
 */
export const getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params
    const service =
      (await Service.findById(id).lean().catch(() => null)) ||
      (await Service.findOne({ externalServiceId: id }).lean())

    if (!service) {
      return res.status(404).json({ message: 'Service not found' })
    }

    const providers = await Provider.find({ service: service._id })
      .select('-documents')
      .sort({ verified: -1, ratingAvg: -1 })
      .lean()

    const reviews = await Review.find({ service: service._id })
      .populate('customer', 'fullName area')
      .populate('provider', 'fullName verified')
      .sort({ reviewedAt: -1 })
      .limit(12)
      .lean()

    return res.json({
      service,
      providers,
      reviews,
    })
  } catch (error) {
    return next(error)
  }
}
