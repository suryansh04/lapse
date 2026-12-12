import { Router } from 'express';
import { validateRequest } from '../../middleware/validateRequest.js';
import * as notificationController from './notification.controller.js';
import {
  listNotificationsQuerySchema,
  notificationIdParamsSchema,
  updateNotificationSchema,
} from './notification.schemas.js';

export const notificationRoutes = Router();

notificationRoutes.get(
  '/users/me/notifications',
  validateRequest({ query: listNotificationsQuerySchema }),
  notificationController.listMyNotifications,
);
notificationRoutes.patch(
  '/users/me/notifications/:notificationId',
  validateRequest({ params: notificationIdParamsSchema, body: updateNotificationSchema }),
  notificationController.markMyNotificationAsRead,
);
