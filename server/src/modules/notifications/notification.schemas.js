import { z } from 'zod';
import { objectIdSchema } from '../../utils/objectIdSchema.js';
import { cursorQueryFields } from '../../utils/pagination.js';

export const listNotificationsQuerySchema = z.strictObject({
  ...cursorQueryFields,
  unread: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .default(false),
});

export const notificationIdParamsSchema = z.strictObject({ notificationId: objectIdSchema });

export const updateNotificationSchema = z.strictObject({ read: z.literal(true) });
