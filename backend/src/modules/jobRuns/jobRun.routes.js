import { Router } from 'express';
import { z } from 'zod';
import { idempotency } from '../../middleware/idempotency/idempotency.js';
import { jobRunLimiter } from '../../middleware/rateLimiters.js';
import { requireJobSecret } from '../../middleware/requireJobSecret.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { dailyJobKey } from '../../utils/dailyJobKey.js';
import { createJobRun } from './jobRun.controller.js';

// The UTC date is the idempotency key, so the job runs at most once per day,
// even if the scheduler retries.
function useDailyIdempotencyKey(req, _res, next) {
  req.headers['idempotency-key'] = dailyJobKey();
  next();
}

export const jobRunRoutes = Router();

jobRunRoutes.post(
  '/job-runs',
  requireJobSecret,
  jobRunLimiter,
  validateRequest({ body: z.strictObject({}) }),
  useDailyIdempotencyKey,
  idempotency,
  createJobRun,
);
