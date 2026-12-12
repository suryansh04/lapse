import { Router } from 'express';
import { requireAdmin } from '../../middleware/authenticate.js';
import { idempotency } from '../../middleware/idempotency/idempotency.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import * as itemController from './item.controller.js';
import {
  createItemSchema,
  createRenewalSchema,
  itemIdParamsSchema,
  listItemsQuerySchema,
  updateItemSchema,
} from './item.schemas.js';

export const itemRoutes = Router();

itemRoutes.get(
  '/items',
  validateRequest({ query: listItemsQuerySchema }),
  itemController.listItems,
);
itemRoutes.post(
  '/items',
  validateRequest({ body: createItemSchema }),
  idempotency,
  itemController.createItem,
);
itemRoutes.get(
  '/items/:itemId',
  validateRequest({ params: itemIdParamsSchema }),
  itemController.getItem,
);
itemRoutes.patch(
  '/items/:itemId',
  validateRequest({ params: itemIdParamsSchema, body: updateItemSchema }),
  itemController.updateItem,
);
itemRoutes.delete(
  '/items/:itemId',
  requireAdmin,
  validateRequest({ params: itemIdParamsSchema }),
  itemController.archiveItem,
);
itemRoutes.post(
  '/items/:itemId/renewals',
  validateRequest({ params: itemIdParamsSchema, body: createRenewalSchema }),
  idempotency,
  itemController.createRenewal,
);
