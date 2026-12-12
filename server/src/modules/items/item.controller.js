import { readExpectedVersion, setItemETag } from '../../utils/itemETag.js';
import * as itemService from './item.service.js';

function sendItem(res, status, item) {
  setItemETag(res, item);
  res.status(status).json({ data: itemService.toItemResponse(item) });
}

export async function listItems(req, res) {
  const { items, meta } = await itemService.listItems(req.validated.query, req.user);
  res.json({ data: items, meta });
}

export async function getItem(req, res) {
  const item = await itemService.findItemOrThrow(req.validated.params.itemId);
  sendItem(res, 200, item);
}

export async function createItem(req, res) {
  const item = await itemService.createItem(req.validated.body, req.user);
  res.location(`/api/v1/items/${item.id}`);
  sendItem(res, 201, item);
}

export async function updateItem(req, res) {
  const item = await itemService.updateItem({
    itemId: req.validated.params.itemId,
    changes: req.validated.body,
    actor: req.user,
    expectedVersion: readExpectedVersion(req),
  });
  sendItem(res, 200, item);
}

export async function createRenewal(req, res) {
  const { itemId } = req.validated.params;
  const item = await itemService.renewItem({
    itemId,
    ...req.validated.body,
    actor: req.user,
    expectedVersion: readExpectedVersion(req),
  });
  // A renewal changes the item; there is no separate renewal resource to point to.
  res.location(`/api/v1/items/${itemId}`);
  sendItem(res, 201, item);
}

export async function archiveItem(req, res) {
  await itemService.archiveItem(req.validated.params.itemId, req.user);
  res.status(204).end();
}
