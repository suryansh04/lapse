import { Link } from 'react-router';
import {
  daysUntil,
  formatDaysLeft,
  ITEM_STATUS_CONFIG,
  RUNWAY_DAYS,
  RUNWAY_PAST_DAYS,
} from '@/lib/itemStatus';
import { cn } from '@/lib/utils';

const PAST_GUTTER = 6; // percent of the width kept for expired items, left of "today"
const LANES = [18, 38, 58, 78]; // vertical positions in percent, so close labels do not overlap

const positionOf = (days) =>
  days < 0
    ? PAST_GUTTER / 2
    : PAST_GUTTER + (Math.min(days, RUNWAY_DAYS) / RUNWAY_DAYS) * (100 - PAST_GUTTER);

const TICKS = [
  { days: 0, label: 'Today' },
  { days: 7, label: '7d' },
  { days: 30, label: '30d' },
  { days: 60, label: '60d' },
  { days: 90, label: '90d' },
];

// A 90-day timeline: every item is a dot at its days left. A hollow dot means the item has no owner.
export function ExpiryRunway({ items }) {
  const summary = `${items.length} items expire in the next ${RUNWAY_DAYS} days or expired in the last ${RUNWAY_PAST_DAYS} days.`;

  return (
    <div className="relative h-72 min-w-220" role="img" aria-label={summary}>
      <div
        className="absolute inset-y-0 left-0 rounded-l-2xl bg-destructive/5"
        style={{ width: `${PAST_GUTTER}%` }}
      />
      <div
        className="absolute inset-y-0 bg-primary/5"
        style={{ left: `${PAST_GUTTER}%`, width: `${positionOf(30) - PAST_GUTTER}%` }}
      />

      {items.map((item, index) => {
        const days = daysUntil(item.expiresAt);
        const left = positionOf(days);
        const labelOnLeft = left > 80;
        const { dotClassName, ringClassName } = ITEM_STATUS_CONFIG[item.status];

        return (
          <Link
            key={item.id}
            to={`/items/${item.id}`}
            tabIndex={-1}
            className={cn(
              'group absolute z-10 flex -translate-y-1/2 items-center gap-2 text-sm whitespace-nowrap',
              labelOnLeft
                ? '-translate-x-[calc(100%-0.375rem)] flex-row-reverse'
                : '-translate-x-1.5',
            )}
            style={{ left: `${left}%`, top: `${LANES[index % LANES.length]}%` }}
          >
            <span
              className={cn(
                'size-3 shrink-0 rounded-full ring-4 ring-card',
                item.owner ? dotClassName : cn('border-2 bg-card', ringClassName),
              )}
            />
            <span className="rounded-md border bg-card px-2 py-1 group-hover:border-foreground/30">
              <span className="font-medium">{item.name}</span>
              <span className="text-muted-foreground"> · {formatDaysLeft(days)}</span>
            </span>
          </Link>
        );
      })}

      <div className="absolute inset-x-0 bottom-0 h-8 border-t">
        {TICKS.map((tick) => (
          <span
            key={tick.days}
            className="absolute top-2 -translate-x-1/2 text-xs text-muted-foreground"
            style={{ left: `${positionOf(tick.days)}%` }}
          >
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}
