import Notification from '../models/Notification.js'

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

  return notification
}
