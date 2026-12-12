import { Router } from 'express';
import { z } from 'zod';
import { validateRequest } from '../../middleware/validateRequest.js';
import { getDashboard } from './dashboard.controller.js';

export const dashboardRoutes = Router();

dashboardRoutes.get('/dashboard', validateRequest({ query: z.strictObject({}) }), getDashboard);
