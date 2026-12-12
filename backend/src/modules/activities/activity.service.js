import { ApiError } from '../../utils/ApiError.js';
import { buildCursorFilter, buildCursorPage, newestFirstSort } from '../../utils/pagination.js';
import { Item } from '../items/item.model.js';
import { Activity } from './activity.model.js';

export function logActivity({ itemId, actorId = null, action, changes = null }) {
  return Activity.create({ item: itemId, actor: actorId, action, changes });
}

export async function logActivities(entries) {
  if (entries.length === 0) return;
  await Activity.insertMany(
    entries.map(({ itemId, actorId = null, action, changes = null }) => ({
      item: itemId,
      actor: actorId,
      action,
      changes,
    })),
  );
}

export async function listItemActivities(itemId, { cursor, limit }) {
  if (!(await Item.exists({ _id: itemId }))) throw ApiError.notFound('Item not found');

  const activities = await Activity.find({ item: itemId, ...buildCursorFilter(cursor) })
    .sort(newestFirstSort)
    .limit(limit + 1)
    .populate('actor', 'name email');

  const { docs, meta } = buildCursorPage(activities, limit);
  return { activities: docs, meta };
}
