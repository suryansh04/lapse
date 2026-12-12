import { ApiError } from '../../utils/ApiError.js';
import { buildCursorFilter, buildCursorPage, newestFirstSort } from '../../utils/pagination.js';
import { Notification } from './notification.model.js';

const ITEM_FIELDS = 'name type identifier expiresAt';

export async function listUserNotifications(userId, { cursor, limit, unread }) {
  const filter = { user: userId, ...(unread && { readAt: null }) };

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ ...filter, ...buildCursorFilter(cursor) })
      .sort(newestFirstSort)
      .limit(limit + 1)
      .populate('item', ITEM_FIELDS),
    Notification.countDocuments({ user: userId, readAt: null }),
  ]);

  const { docs, meta } = buildCursorPage(notifications, limit);
  return { notifications: docs, meta: { ...meta, unreadCount } };
}

export async function markNotificationAsRead(userId, notificationId) {
  // Only the first call sets readAt, so repeating the request changes nothing.
  await Notification.updateOne(
    { _id: notificationId, user: userId, readAt: null },
    { readAt: new Date() },
  );

  const notification = await Notification.findOne({ _id: notificationId, user: userId }).populate(
    'item',
    ITEM_FIELDS,
  );
  if (!notification) throw ApiError.notFound('Notification not found');
  return notification;
}
