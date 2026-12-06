import User from '../models/User.js'
import Customer from '../models/Customer.js'
import Provider from '../models/Provider.js'
import Service from '../models/Service.js'
import Wallet from '../models/Wallet.js'
import { generateToken } from '../utils/tokenUtils.js'

const buildUserPayload = async (user) => {
  const safeUser = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    area: user.area,
    city: user.city,
    preferredLanguage: user.preferredLanguage,
    createdAt: user.createdAt,
  }

  let profile = null
  if (user.role === 'customer') {
    profile = await Customer.findOne({ user: user._id }).lean()
  } else if (user.role === 'provider') {
    profile = await Provider.findOne({ user: user._id })
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .lean()
  }

  const wallet = await Wallet.findOne({ user: user._id }).lean()

  return {
    user: safeUser,
    profile,
    walletBalancePkr: wallet ? wallet.balancePkr : 0,
  }
}

/**
 * POST /api/auth/register
 * Registers a customer account. Role is enforced server-side.
 */
export const registerCustomer = async (req, res, next) => {
  try {
    const { name, email, password, phone, area, city, address, gender, preferredLanguage } = req.body

    const existing = await User.findOne({ email: email.toLowerCase().trim() })
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'customer',
      phone: phone || '',
      area: area || 'Gulshan-e-Iqbal',
      city: city || 'Karachi',
      preferredLanguage: preferredLanguage || 'en',
    })

    await Customer.create({
      user: user._id,
      fullName: user.name,
      gender: ['M', 'F', 'Other'].includes(gender) ? gender : 'Other',
      email: user.email,
      phone: user.phone,
      area: user.area,
      city: user.city,
      address: address || '',
      preferredLanguage: preferredLanguage === 'ur' ? 'Urdu' : 'English',
    })

    await Wallet.create({
      user: user._id,
      balancePkr: 0,
    })

    const token = generateToken(user)
    const payload = await buildUserPayload(user)

    return res.status(201).json({
      message: 'Customer registered successfully',
      token,
      ...payload,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/auth/register-provider
 * Registers a provider account with Pending verification status.
 */
export const registerProvider = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      area,
      areasServed,
      serviceId,
      yearsExperience,
      bio,
      gender,
      preferredLanguage,
    } = req.body

    const existing = await User.findOne({ email: email.toLowerCase().trim() })
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }

    let serviceDoc = null
    if (serviceId) {
      serviceDoc =
        (await Service.findById(serviceId).catch(() => null)) ||
        (await Service.findOne({ externalServiceId: serviceId }))
    }
    if (!serviceDoc) {
      return res.status(400).json({ message: 'Please select a valid service' })
    }

    const normalizedAreas = Array.isArray(areasServed)
      ? areasServed.map((a) => String(a).trim()).filter(Boolean)
      : String(areasServed || area || 'Gulshan-e-Iqbal')
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)

    const user = await User.create({
      name,
      email,
      password,
      role: 'provider',
      phone: phone || '',
      area: normalizedAreas[0] || 'Gulshan-e-Iqbal',
      city: 'Karachi',
      preferredLanguage: preferredLanguage || 'en',
    })

    await Provider.create({
      user: user._id,
      fullName: user.name,
      gender: ['M', 'F', 'Other'].includes(gender) ? gender : 'Other',
      service: serviceDoc._id,
      externalServiceId: serviceDoc.externalServiceId,
      category: serviceDoc.category,
      serviceName: serviceDoc.serviceName,
      areasServed: normalizedAreas.length ? normalizedAreas : ['Gulshan-e-Iqbal'],
      yearsExperience: Number(yearsExperience) || 1,
      bio: bio || '',
      verificationStatus: 'Pending',
      verified: false,
      ratingAvg: 0,
      totalReviews: 0,
    })

    const token = generateToken(user)
    const payload = await buildUserPayload(user)

    return res.status(201).json({
      message: 'Provider registered. Please upload verification documents to get verified.',
      token,
      ...payload,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/auth/register-admin
 * Registers an admin account only if inviteCode matches process.env.ADMIN_INVITE_CODE.
 */
export const registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password, inviteCode } = req.body
    const expectedCode = process.env.ADMIN_INVITE_CODE

    if (!expectedCode || inviteCode !== expectedCode) {
      return res.status(403).json({ message: 'Invalid admin invite code' })
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() })
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'admin',
    })

    const token = generateToken(user)
    const payload = await buildUserPayload(user)

    return res.status(201).json({
      message: 'Admin account created successfully',
      token,
      ...payload,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password')

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated' })
    }

    const token = generateToken(user)
    const payload = await buildUserPayload(user)

    return res.json({
      message: 'Logged in successfully',
      token,
      ...payload,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/auth/logout
 */
export const logout = async (req, res) => {
  return res.json({ message: 'Logged out successfully' })
}

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res, next) => {
  try {
    const payload = await buildUserPayload(req.user)
    return res.json(payload)
  } catch (error) {
    return next(error)
  }
}

/**
 * PUT /api/auth/profile
 * Updates safe user profile fields. Never changes role or verification status.
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, area, city, preferredLanguage, address, gender, bio, areasServed, yearsExperience, isAvailable } = req.body

    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (name) user.name = name.trim()
    if (phone !== undefined) user.phone = String(phone).trim()
    if (area) user.area = area.trim()
    if (city) user.city = city.trim()
    if (preferredLanguage && ['en', 'ur', 'roman_ur'].includes(preferredLanguage)) {
      user.preferredLanguage = preferredLanguage
    }
    await user.save()

    if (user.role === 'customer') {
      const customerUpdates = {}
      if (name) customerUpdates.fullName = name.trim()
      if (phone !== undefined) customerUpdates.phone = String(phone).trim()
      if (area) customerUpdates.area = area.trim()
      if (city) customerUpdates.city = city.trim()
      if (address !== undefined) customerUpdates.address = String(address).trim()
      if (gender && ['M', 'F', 'Other'].includes(gender)) customerUpdates.gender = gender
      if (preferredLanguage) {
        customerUpdates.preferredLanguage = preferredLanguage === 'ur' ? 'Urdu' : 'English'
      }
      await Customer.findOneAndUpdate({ user: user._id }, customerUpdates)
    } else if (user.role === 'provider') {
      const providerUpdates = {}
      if (name) providerUpdates.fullName = name.trim()
      if (bio !== undefined) providerUpdates.bio = String(bio).trim()
      if (yearsExperience !== undefined) providerUpdates.yearsExperience = Math.max(0, Number(yearsExperience) || 0)
      if (isAvailable !== undefined) providerUpdates.isAvailable = Boolean(isAvailable)
      if (Array.isArray(areasServed)) {
        providerUpdates.areasServed = areasServed.map((a) => String(a).trim()).filter(Boolean)
      }
      await Provider.findOneAndUpdate({ user: user._id }, providerUpdates)
    }

    const payload = await buildUserPayload(user)
    return res.json({
      message: 'Profile updated successfully',
      ...payload,
    })
  } catch (error) {
    return next(error)
  }
}
