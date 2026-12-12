import { Router } from 'express';
import { requireAdmin } from '../../middleware/authenticate.js';
import { idempotency } from '../../middleware/idempotency/idempotency.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import * as userController from './user.controller.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateMeSchema,
  updateUserSchema,
  userIdParamsSchema,
} from './user.schemas.js';

export const userRoutes = Router();

userRoutes.get('/users/me', validateRequest({}), userController.getMe);
userRoutes.patch('/users/me', validateRequest({ body: updateMeSchema }), userController.updateMe);

userRoutes.get(
  '/users',
  validateRequest({ query: listUsersQuerySchema }),
  userController.listUsers,
);
userRoutes.post(
  '/users',
  requireAdmin,
  validateRequest({ body: createUserSchema }),
  idempotency,
  userController.createUser,
);
userRoutes.patch(
  '/users/:userId',
  requireAdmin,
  validateRequest({ params: userIdParamsSchema, body: updateUserSchema }),
  userController.updateUser,
);
