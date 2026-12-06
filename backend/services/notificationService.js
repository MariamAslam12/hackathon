import Notification from '../models/Notification.js'
import { emitToUser, emitToBooking } from '../sockets/socketHandler.js'

const getUserIdStr = (val) => {
  if (!val) return null
  if (typeof val === 'string') return val
  if (val._id) return val._id.toString()
  return val.toString()
}

export const createAndEmitNotification = async ({
  recipientId,
  role,
  title,
  message,
  type = 'system',
  bookingId,
  trackingNumber,
}) => {
  const idStr = getUserIdStr(recipientId)
  if (!idStr) return null

  const notification = await Notification.create({
    recipient: idStr,
    role,
    title,
    message,
    type,
    booking: bookingId,
    trackingNumber,
  })

  emitToUser(idStr, 'notification:new', notification)
  return notification
}

export const emitBookingUpdate = ({ booking, historyEntry }) => {
  if (!booking) return
  const payload = {
    bookingId: booking._id.toString(),
    trackingNumber: booking.trackingNumber,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    booking,
    historyEntry,
  }

  const customerUserId = getUserIdStr(booking.customerUser) || getUserIdStr(booking.customer?.user)
  const providerUserId = getUserIdStr(booking.providerUser) || getUserIdStr(booking.provider?.user)

  if (customerUserId) emitToUser(customerUserId, 'booking:updated', payload)
  if (providerUserId) emitToUser(providerUserId, 'booking:updated', payload)
  emitToBooking(booking._id, 'booking:updated', payload)
}
