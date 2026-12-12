import { Router } from 'express';
import { loginLimiter } from '../../middleware/rateLimiters.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import * as sessionController from './session.controller.js';
import { createSessionSchema } from './session.schemas.js';

export const sessionRoutes = Router();

sessionRoutes.post(
  '/sessions',
  loginLimiter,
  validateRequest({ body: createSessionSchema }),
  sessionController.createSession,
);
