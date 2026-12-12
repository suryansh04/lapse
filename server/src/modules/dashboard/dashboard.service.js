import { Item } from '../items/item.model.js';
import { toItemResponse } from '../items/item.service.js';
import { buildStatusFilter, ITEM_STATUSES } from '../items/item.status.js';

const UPCOMING_LIMIT = 5;

// One $facet query returns every count in one database round trip.
function buildCountFacets(now) {
  const facets = Object.fromEntries(
    ITEM_STATUSES.map((status) => [
      status,
      [{ $match: buildStatusFilter([status], now) }, { $count: 'count' }],
    ]),
  );
  facets.unowned = [{ $match: { owner: null } }, { $count: 'count' }];
  facets.total = [{ $count: 'count' }];
  return facets;
}

export async function getDashboardSummary(now = new Date()) {
  const [[counts], upcomingItems] = await Promise.all([
    Item.aggregate([{ $match: { archivedAt: null } }, { $facet: buildCountFacets(now) }]),
    Item.find({ archivedAt: null, expiresAt: { $gte: now } })
      .sort({ expiresAt: 1, _id: 1 })
      .limit(UPCOMING_LIMIT)
      .populate('owner', 'name email'),
  ]);

  const countOf = (facet) => counts[facet][0]?.count ?? 0;

  return {
    statusCounts: Object.fromEntries(ITEM_STATUSES.map((status) => [status, countOf(status)])),
    unownedCount: countOf('unowned'),
    totalCount: countOf('total'),
    upcoming: upcomingItems.map((item) => toItemResponse(item, now)),
  };
}
