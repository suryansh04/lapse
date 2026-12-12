import { ApiError } from '../../utils/ApiError.js';
import { buildCursorFilter, buildCursorPage, newestFirstSort } from '../../utils/pagination.js';
import { Item } from '../items/item.model.js';
import { Activity } from './activity.model.js';

// The change is already saved. Throwing here would make the client retry it.
async function writeHistory(write) {
  try {
    await write();
  } catch (err) {
    console.error('Failed to write item history', err);
  }
}

const toActivity = ({ itemId, actorId = null, action, changes = null }) => ({
  item: itemId,
  actor: actorId,
  action,
  changes,
});

export function logActivity(entry) {
  return writeHistory(() => Activity.create(toActivity(entry)));
}

export async function logActivities(entries) {
  if (entries.length === 0) return;
  await writeHistory(() => Activity.insertMany(entries.map(toActivity)));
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
