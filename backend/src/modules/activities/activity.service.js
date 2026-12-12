import { ApiError } from '../../utils/ApiError.js';
import { buildCursorFilter, buildCursorPage, newestFirstSort } from '../../utils/pagination.js';
import { Item } from '../items/item.model.js';
import { Activity } from './activity.model.js';

// History is written after the change is saved. If it fails, the request must still
// succeed: an error would make the client retry a change that is already done.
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
