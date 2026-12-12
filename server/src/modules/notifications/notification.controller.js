import * as notificationService from './notification.service.js';

export async function listMyNotifications(req, res) {
  const { notifications, meta } = await notificationService.listUserNotifications(
    req.user.id,
    req.validated.query,
  );
  res.json({ data: notifications, meta });
}

export async function markMyNotificationAsRead(req, res) {
  const notification = await notificationService.markNotificationAsRead(
    req.user.id,
    req.validated.params.notificationId,
  );
  res.json({ data: notification });
}
