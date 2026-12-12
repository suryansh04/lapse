import { ApiError } from '../../utils/ApiError.js';
import { domainSchema } from '../../utils/domainSchema.js';
import { escapeRegex } from '../../utils/escapeRegex.js';
import { buildPageMeta } from '../../utils/pagination.js';
import { logActivity } from '../activities/activity.service.js';
import { User } from '../users/user.model.js';
import { Item } from './item.model.js';
import { buildStatusFilter, getItemStatus } from './item.status.js';

const DOMAIN_TYPES = ['ssl_certificate', 'domain'];
const OWNER_FIELDS = 'name email';

export function toItemResponse(item, now = new Date()) {
  return { ...item.toJSON(), status: getItemStatus(item.expiresAt, now) };
}

export async function findItemOrThrow(itemId) {
  const item = await Item.findById(itemId).populate('owner', OWNER_FIELDS);
  if (!item) throw ApiError.notFound('Item not found');
  return item;
}

const itemChangedError = () =>
  new ApiError(
    412,
    'PRECONDITION_FAILED',
    'This item changed after you loaded it. Reload and try again.',
  );

export function assertVersionMatches(item, expectedVersion) {
  if (expectedVersion !== undefined && item.version !== expectedVersion) {
    throw itemChangedError();
  }
}

// Rules that depend on more than one field, so they cannot live in the Zod schema alone.
// Returns the identifier in its stored form (domains are lowercase).
function checkCrossFieldRules({ type, identifier, autoCheckEnabled }) {
  let normalizedIdentifier = identifier;

  if (DOMAIN_TYPES.includes(type) && identifier) {
    const parsed = domainSchema.safeParse(identifier);
    if (!parsed.success) {
      throw ApiError.badRequest('Request data is not valid', 'VALIDATION_ERROR', [
        { field: 'body.identifier', message: `Must be a domain name for type ${type}` },
      ]);
    }
    normalizedIdentifier = parsed.data;
  }

  if (autoCheckEnabled && (type !== 'ssl_certificate' || !normalizedIdentifier)) {
    throw ApiError.badRequest('Request data is not valid', 'VALIDATION_ERROR', [
      { field: 'body.autoCheck', message: 'Needs type ssl_certificate and a domain identifier' },
    ]);
  }

  return normalizedIdentifier;
}

async function assertActiveOwner(ownerId) {
  if (ownerId && !(await User.exists({ _id: ownerId, isActive: true }))) {
    throw ApiError.badRequest('Request data is not valid', 'VALIDATION_ERROR', [
      { field: 'body.owner', message: 'Must be an active user' },
    ]);
  }
}

// The unique index is the real duplicate check; this gives its error a clear code.
async function withDuplicateCheck(write) {
  try {
    return await write();
  } catch (err) {
    if (err.code !== 11000) throw err;
    throw ApiError.conflict(
      'DUPLICATE_ITEM',
      'An active item with this type and identifier already exists',
    );
  }
}

function buildListFilter(query, currentUserId, now) {
  const conditions = [];

  if (!query.includeArchived) conditions.push({ archivedAt: null });
  if (query.type) conditions.push({ type: { $in: query.type } });
  if (query.status) conditions.push(buildStatusFilter(query.status, now));
  if (query.expiresAfter) conditions.push({ expiresAt: { $gte: query.expiresAfter } });
  if (query.expiresBefore) conditions.push({ expiresAt: { $lte: query.expiresBefore } });

  if (query.owner === 'me') conditions.push({ owner: currentUserId });
  else if (query.owner === 'unowned') conditions.push({ owner: null });
  else if (query.owner) conditions.push({ owner: query.owner });

  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    conditions.push({ $or: [{ name: pattern }, { identifier: pattern }, { provider: pattern }] });
  }

  return conditions.length > 0 ? { $and: conditions } : {};
}

function parseSort(sort) {
  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.replace(/^-/, '');
  // _id breaks ties, so pages never repeat or skip items with the same value.
  return { [field]: direction, _id: direction };
}

export async function listItems(query, currentUser) {
  const now = new Date();
  const filter = buildListFilter(query, currentUser.id, now);
  const { page, limit } = query;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort(parseSort(query.sort))
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', OWNER_FIELDS),
    Item.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => toItemResponse(item, now)),
    meta: buildPageMeta({ page, limit, total }),
  };
}

export async function createItem(fields, actor) {
  const identifier = checkCrossFieldRules({
    type: fields.type,
    identifier: fields.identifier,
    autoCheckEnabled: fields.autoCheck?.enabled,
  });
  await assertActiveOwner(fields.owner);

  const item = await withDuplicateCheck(() =>
    Item.create({ ...fields, identifier, createdBy: actor.id }),
  );
  await logActivity({ itemId: item._id, actorId: actor.id, action: 'created' });
  return item.populate('owner', OWNER_FIELDS);
}

const sameValue = (a, b) => {
  if (a instanceof Date || b instanceof Date) return a?.getTime?.() === b?.getTime?.();
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
};

function currentValueOf(item, field) {
  if (field === 'owner') return item.owner?._id?.toString() ?? null;
  if (field === 'autoCheck') return { enabled: item.autoCheck.enabled };
  if (field === 'alertDays') return [...item.alertDays];
  return item[field] ?? null;
}

// Writes only when the version is still the one we read, so two people saving at once
// cannot silently overwrite each other.
export async function saveItemChanges(item, setFields) {
  const updated = await withDuplicateCheck(() =>
    Item.findOneAndUpdate(
      { _id: item._id, version: item.version },
      { $set: setFields, $inc: { version: 1 } },
      { returnDocument: 'after', runValidators: true },
    ).populate('owner', OWNER_FIELDS),
  );

  if (!updated) throw itemChangedError();
  return updated;
}

async function restoreItem(item, actor) {
  if (actor.role !== 'admin') throw ApiError.forbidden('Only admins can restore items');
  if (!item.archivedAt) return item;

  const restored = await saveItemChanges(item, { archivedAt: null });
  await logActivity({ itemId: item._id, actorId: actor.id, action: 'restored' });
  return restored;
}

export async function updateItem({ itemId, changes, actor, expectedVersion }) {
  const item = await findItemOrThrow(itemId);
  assertVersionMatches(item, expectedVersion);

  if (changes.archived === false) return restoreItem(item, actor);
  if (item.archivedAt) {
    throw ApiError.conflict('ITEM_ARCHIVED', 'Restore this item before you change it');
  }

  const proposed = { ...changes };
  if ('type' in changes || 'identifier' in changes || 'autoCheck' in changes) {
    const identifier = checkCrossFieldRules({
      type: changes.type ?? item.type,
      identifier: 'identifier' in changes ? changes.identifier : item.identifier,
      autoCheckEnabled: (changes.autoCheck ?? item.autoCheck).enabled,
    });
    if ('identifier' in changes) proposed.identifier = identifier;
  }

  const changedFields = Object.keys(proposed).filter(
    (field) => !sameValue(currentValueOf(item, field), proposed[field]),
  );
  // Same values as now: nothing to save, so PATCH stays idempotent.
  if (changedFields.length === 0) return item;

  if (changedFields.includes('owner')) await assertActiveOwner(proposed.owner);

  const setFields = {};
  const activityChanges = {};
  for (const field of changedFields) {
    const path = field === 'autoCheck' ? 'autoCheck.enabled' : field;
    setFields[path] = field === 'autoCheck' ? proposed.autoCheck.enabled : proposed[field];
    activityChanges[field] = { from: currentValueOf(item, field), to: proposed[field] };
  }

  const updated = await saveItemChanges(item, setFields);
  const onlyOwnerChanged = changedFields.length === 1 && changedFields[0] === 'owner';
  await logActivity({
    itemId: item._id,
    actorId: actor.id,
    action: onlyOwnerChanged ? 'owner_changed' : 'updated',
    changes: activityChanges,
  });
  return updated;
}

export async function renewItem({ itemId, newExpiresAt, note, actor, expectedVersion }) {
  const item = await findItemOrThrow(itemId);
  assertVersionMatches(item, expectedVersion);

  if (item.archivedAt) {
    throw ApiError.conflict('ITEM_ARCHIVED', 'Restore this item before you renew it');
  }
  if (newExpiresAt <= item.expiresAt) {
    throw ApiError.badRequest('Request data is not valid', 'VALIDATION_ERROR', [
      { field: 'body.newExpiresAt', message: 'Must be later than the current expiry date' },
    ]);
  }

  const renewed = await saveItemChanges(item, { expiresAt: newExpiresAt });
  await logActivity({
    itemId: item._id,
    actorId: actor.id,
    action: 'renewed',
    changes: { expiresAt: { from: item.expiresAt, to: newExpiresAt }, note: note ?? null },
  });
  return renewed;
}

export async function archiveItem(itemId, actor) {
  const archived = await Item.findOneAndUpdate(
    { _id: itemId, archivedAt: null },
    { $set: { archivedAt: new Date() }, $inc: { version: 1 } },
  );

  if (archived) {
    await logActivity({ itemId, actorId: actor.id, action: 'archived' });
    return;
  }
  // Archiving twice is not an error: DELETE is idempotent.
  if (!(await Item.exists({ _id: itemId }))) throw ApiError.notFound('Item not found');
}
