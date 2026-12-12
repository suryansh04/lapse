import { CircleAlert, CircleCheck, CircleX, Clock } from 'lucide-react';

// The server decides the status. Every status gets an icon and a label, never colour alone.
export const ITEM_STATUS_CONFIG = {
  expired: {
    label: 'Expired',
    className: 'bg-destructive/10 text-destructive',
    dotClassName: 'bg-destructive',
    ringClassName: 'border-destructive',
    icon: CircleX,
  },
  critical: {
    label: 'Critical',
    className: 'bg-primary/10 text-primary',
    dotClassName: 'bg-primary',
    ringClassName: 'border-primary',
    icon: CircleAlert,
  },
  warning: {
    label: 'Warning',
    className: 'bg-warning/10 text-warning',
    dotClassName: 'bg-warning',
    ringClassName: 'border-warning',
    icon: Clock,
  },
  ok: {
    label: 'OK',
    className: 'bg-success/10 text-success',
    dotClassName: 'bg-success',
    ringClassName: 'border-success',
    icon: CircleCheck,
  },
};

export const ITEM_STATUSES = Object.keys(ITEM_STATUS_CONFIG);

// Same thresholds as the server.
export const CRITICAL_DAYS = 7;
export const WARNING_DAYS = 30;
export const RUNWAY_DAYS = 90;
// Older expired items live in the Expired card, not on the runway.
export const RUNWAY_PAST_DAYS = 30;

export const DAY_MS = 24 * 60 * 60 * 1000;

// Part of a day left counts as a day. After expiry it is at least 1 day ago, never Today.
export function daysUntil(date, now = new Date()) {
  const days = (new Date(date).getTime() - now.getTime()) / DAY_MS;
  return days >= 0 ? Math.ceil(days) : -Math.max(1, Math.floor(-days));
}

export function formatDaysLeft(days) {
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} ago`;
  if (days === 0) return 'Today';
  return `${days} day${days === 1 ? '' : 's'} left`;
}
