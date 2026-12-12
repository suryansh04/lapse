export const DAY_MS = 24 * 60 * 60 * 1000;
const CRITICAL_DAYS = 7;
const WARNING_DAYS = 30;

export const ITEM_STATUSES = ['expired', 'critical', 'warning', 'ok'];

const addDays = (date, days) => new Date(date.getTime() + days * DAY_MS);

// Status depends on "now", so it is calculated on every read and never stored.
export function getItemStatus(expiresAt, now = new Date()) {
  if (expiresAt < now) return 'expired';
  if (expiresAt <= addDays(now, CRITICAL_DAYS)) return 'critical';
  if (expiresAt <= addDays(now, WARNING_DAYS)) return 'warning';
  return 'ok';
}

// The same rules as getItemStatus, written as MongoDB date ranges for queries.
function expiresAtRangeFor(status, now) {
  const criticalEnd = addDays(now, CRITICAL_DAYS);
  const warningEnd = addDays(now, WARNING_DAYS);
  const ranges = {
    expired: { $lt: now },
    critical: { $gte: now, $lte: criticalEnd },
    warning: { $gt: criticalEnd, $lte: warningEnd },
    ok: { $gt: warningEnd },
  };
  return ranges[status];
}

export function buildStatusFilter(statuses, now = new Date()) {
  return { $or: statuses.map((status) => ({ expiresAt: expiresAtRangeFor(status, now) })) };
}
