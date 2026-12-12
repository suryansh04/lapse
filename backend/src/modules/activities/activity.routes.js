import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../middleware/validateRequest.js';
import { objectIdSchema } from '../../utils/objectIdSchema.js';
import { cursorQueryFields } from '../../utils/pagination.js';
import { listActivities } from './activity.controller.js';

const activityRequestSchemas = {
  params: z.strictObject({ itemId: objectIdSchema }),
  query: z.strictObject(cursorQueryFields),
};

export const activityRoutes = Router();

activityRoutes.get(
  '/items/:itemId/activities',
  validateRequest(activityRequestSchemas),
  listActivities,
);
