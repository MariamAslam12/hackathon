import mongoose from 'mongoose'
import Booking from '../models/Booking.js'
import Customer from '../models/Customer.js'
import Provider from '../models/Provider.js'
import Payment from '../models/Payment.js'
import Wallet from '../models/Wallet.js'
import WalletTransaction from '../models/WalletTransaction.js'
import { getNextTransactionId } from '../models/Counter.js'
import { createAndEmitNotification, emitBookingUpdate } from '../services/notificationService.js'

const verifyBookingAccess = async (booking, user) => {
  if (user.role === 'admin') return true
  if (user.role === 'customer') {
    if (booking.customerUser && booking.customerUser.toString() === user._id.toString()) return true
    const cust = await Customer.findOne({ user: user._id }, '_id').lean()
    return Boolean(cust && booking.customer.toString() === cust._id.toString())
  }
  if (user.role === 'provider') {
    if (booking.providerUser && booking.providerUser.toString() === user._id.toString()) return true
    const prov = await Provider.findOne({ user: user._id }, '_id').lean()
    return Boolean(prov && booking.provider.toString() === prov._id.toString())
  }
  return false
}

/**
 * POST /api/payments/pay
 * Simulated booking payment with strict idempotency & atomic wallet deduction.
 */
export const payForBooking = async (req, res, next) => {
  const idempotencyKey =
    (req.headers['idempotency-key'] || req.body.idempotencyKey || '').trim()

  if (!idempotencyKey) {
    return res.status(400).json({ message: 'Idempotency key is required for payment requests' })
  }

  try {
    // 1. Idempotency check: return existing payment if this key was already processed
    const existingPayment = await Payment.findOne({ idempotencyKey }).lean()
    if (existingPayment) {
      const existingBooking = await Booking.findById(existingPayment.booking)
        .populate('service', 'serviceName category')
        .populate('provider', 'fullName verified')
        .populate('customer', 'fullName area')
        .lean()
      const wallet = await Wallet.findOne({ user: req.user._id }).lean()
      return res.status(200).json({
        message: 'Payment already processed (idempotent retry protected)',
        idempotentReplay: true,
        payment: existingPayment,
        booking: existingBooking,
        walletBalancePkr: wallet?.balancePkr ?? 0,
      })
    }

    const { bookingId, paymentMethod = 'Sahulat Wallet' } = req.body
    const booking = await Booking.findById(bookingId)
      .populate('service', 'serviceName category')
      .populate('provider', 'fullName verified user')
      .populate('customer', 'fullName area')

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    // 2. Ownership check
    const isOwner = await verifyBookingAccess(booking, req.user)
    if (!isOwner || req.user.role !== 'customer') {
      return res.status(403).json({ message: 'Forbidden: you cannot pay for this booking' })
    }

    if (booking.status === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot pay for a cancelled booking' })
    }

    if (booking.paymentStatus === 'Successful') {
      const paidRecord = await Payment.findOne({ booking: booking._id, status: 'Successful' }).lean()
      return res.status(409).json({
        message: 'This booking has already been paid',
        payment: paidRecord,
      })
    }

    const amountPkr = booking.quotedPricePkr
    const transactionId = await getNextTransactionId()

    let updatedWallet = await Wallet.findOne({ user: req.user._id })
    if (!updatedWallet) {
      updatedWallet = await Wallet.create({ user: req.user._id, balancePkr: 0, isSimulated: true })
    }

    let createdPayment = null

    // 3. Atomic MongoDB transaction + conditional balance guard
    const session = await mongoose.startSession()
    try {
      await session.withTransaction(async () => {
        // Re-check idempotency inside transaction
        const dup = await Payment.findOne({ idempotencyKey }).session(session)
        if (dup) {
          createdPayment = dup
          return
        }

        // Atomically claim the booking payment status to prevent concurrent double payments
        const claimedBooking = await Booking.findOneAndUpdate(
          { _id: booking._id, paymentStatus: { $ne: 'Successful' } },
          {
            paymentStatus: paymentMethod === 'Cash on Service' ? 'Pending' : 'Successful',
            paymentMethod,
          },
          { returnDocument: 'after', session },
        )

        if (!claimedBooking) {
          throw Object.assign(new Error('This booking has already been paid'), { statusCode: 409 })
        }

        if (paymentMethod === 'Sahulat Wallet') {
          const debited = await Wallet.findOneAndUpdate(
            { user: req.user._id, balancePkr: { $gte: amountPkr } },
            { $inc: { balancePkr: -amountPkr } },
            { returnDocument: 'after', session },
          )

          if (!debited) {
            throw Object.assign(
              new Error(
                `Insufficient Sahulat Wallet balance. Required: Rs. ${amountPkr.toLocaleString()}`,
              ),
              { statusCode: 400 },
            )
          }

          updatedWallet = debited

          await WalletTransaction.create(
            [
              {
                wallet: debited._id,
                user: req.user._id,
                type: 'debit',
                amountPkr,
                balanceAfterPkr: debited.balancePkr,
                description: `Payment for ${booking.service?.serviceName || 'Service'} (${booking.trackingNumber})`,
                referenceId: transactionId,
                idempotencyKey,
                booking: booking._id,
                isSimulated: true,
              },
            ],
            { session },
          )
        }

        const [paymentDoc] = await Payment.create(
          [
            {
              transactionId,
              booking: booking._id,
              customer: booking.customer?._id || booking.customer,
              customerUser: req.user._id,
              amountPkr,
              method: paymentMethod,
              status: paymentMethod === 'Cash on Service' ? 'Pending' : 'Successful',
              idempotencyKey,
              isSimulated: true,
              paidAt: new Date(),
              isSeeded: false,
            },
          ],
          { session },
        )

        createdPayment = paymentDoc
      })
    } finally {
      await session.endSession()
    }

    const refreshedBooking = await Booking.findById(booking._id)
      .populate('service', 'serviceName category')
      .populate('provider', 'fullName verified user')
      .populate('customer', 'fullName area')
      .lean()

    // Emit live update & notification
    emitBookingUpdate({ booking: refreshedBooking })

    await createAndEmitNotification({
      recipientId: req.user._id,
      role: 'customer',
      title: 'Simulated Payment Confirmed',
      message: `Payment of Rs. ${amountPkr.toLocaleString()} via ${paymentMethod} for ${booking.trackingNumber} succeeded (${createdPayment.transactionId}).`,
      type: 'payment',
      bookingId: booking._id,
      trackingNumber: booking.trackingNumber,
    })

    if (booking.provider?.user) {
      await createAndEmitNotification({
        recipientId: booking.provider.user,
        role: 'provider',
        title: 'Booking Payment Received',
        message: `Customer completed simulated ${paymentMethod} payment for ${booking.trackingNumber} (Rs. ${amountPkr.toLocaleString()}).`,
        type: 'payment',
        bookingId: booking._id,
        trackingNumber: booking.trackingNumber,
      })
    }

    return res.status(201).json({
      message: 'Simulated payment confirmed',
      payment: createdPayment,
      booking: refreshedBooking,
      walletBalancePkr: updatedWallet.balancePkr,
    })
  } catch (error) {
    if (error?.statusCode) {
      return res.status(error.statusCode).json({ message: error.message })
    }
    // Handle duplicate idempotency race safely
    if (error?.code === 11000 && error?.keyPattern?.idempotencyKey) {
      const existingPayment = await Payment.findOne({ idempotencyKey }).lean()
      const wallet = await Wallet.findOne({ user: req.user._id }).lean()
      return res.status(200).json({
        message: 'Payment already processed (idempotent retry protected)',
        idempotentReplay: true,
        payment: existingPayment,
        walletBalancePkr: wallet?.balancePkr ?? 0,
      })
    }
    return next(error)
  }
}

/**
 * GET /api/payments/my
 */
export const getMyPayments = async (req, res, next) => {
  try {
    const cust = await Customer.findOne({ user: req.user._id }, '_id').lean()
    const filter = cust
      ? { $or: [{ customerUser: req.user._id }, { customer: cust._id }] }
      : { customerUser: req.user._id }

    const payments = await Payment.find(filter)
      .populate({
        path: 'booking',
        select: 'trackingNumber status area scheduledDate scheduledTime service provider',
        populate: [
          { path: 'service', select: 'serviceName category' },
          { path: 'provider', select: 'fullName verified' },
        ],
      })
      .sort({ paidAt: -1 })
      .limit(50)
      .lean()

    return res.json({ payments })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/payments/receipt/:bookingId
 */
export const getBookingReceipt = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('service', 'serviceName category minPricePkr maxPricePkr')
      .populate('provider', 'fullName verified verificationStatus areasServed')
      .populate('customer', 'fullName area phone address')
      .lean()

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' })
    }

    const authorized = await verifyBookingAccess(booking, req.user)
    if (!authorized) {
      return res.status(403).json({ message: 'Forbidden: cannot access this receipt' })
    }

    const payment = await Payment.findOne({ booking: booking._id }).sort({ createdAt: -1 }).lean()
    if (!payment) {
      return res.status(404).json({ message: 'No payment record found for this booking yet' })
    }

    return res.json({
      receipt: {
        transactionId: payment.transactionId,
        trackingNumber: booking.trackingNumber,
        amountPkr: payment.amountPkr,
        method: payment.method,
        status: payment.status,
        paidAt: payment.paidAt,
        isSimulated: true,
        customer: booking.customer,
        provider: booking.provider,
        service: booking.service,
        area: booking.area,
        scheduledDate: booking.scheduledDate,
        scheduledTime: booking.scheduledTime,
      },
    })
  } catch (error) {
    return next(error)
  }
}
