import { CircleAlert, CircleCheck, CircleX, Clock } from 'lucide-react';

// The server decides the status; these are only its labels, colours and icons.
// Each status has a colour, an icon and a word, so it never depends on colour alone.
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

// Same thresholds as the server, used only to draw the days-left bar and runway.
export const CRITICAL_DAYS = 7;
export const WARNING_DAYS = 30;
export const RUNWAY_DAYS = 90;

export const DAY_MS = 24 * 60 * 60 * 1000;

export function daysUntil(date, now = new Date()) {
  return Math.ceil((new Date(date).getTime() - now.getTime()) / DAY_MS);
}

export function formatDaysLeft(days) {
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} ago`;
  if (days === 0) return 'Today';
  return `${days} day${days === 1 ? '' : 's'} left`;
}
