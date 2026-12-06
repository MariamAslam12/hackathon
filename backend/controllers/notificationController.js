import Notification from '../models/Notification.js'

/**
 * GET /api/notifications
 */
export const getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    return res.json({ notifications, unreadCount })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/notifications/:id/read
 */
export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true, readAt: new Date() },
      { returnDocument: 'after' },
    )

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    return res.json({ notification })
  } catch (error) {
    return next(error)
  }
}

/**
 * PATCH /api/notifications/read-all
 */
export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() },
    )

    return res.json({ message: 'All notifications marked as read' })
  } catch (error) {
    return next(error)
  }
}
