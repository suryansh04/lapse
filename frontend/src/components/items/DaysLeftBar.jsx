import {
  CRITICAL_DAYS,
  WARNING_DAYS,
  daysUntil,
  formatDaysLeft,
  ITEM_STATUS_CONFIG,
} from '@/lib/itemStatus';
import { cn } from '@/lib/utils';

const SCALE_DAYS = 90;
const markPosition = (days) => `${(days / SCALE_DAYS) * 100}%`;

// Marks at 7 and 30 days: where an item turns critical and warning.
export function DaysLeftBar({ expiresAt, status, className }) {
  const days = daysUntil(expiresAt);
  const fill = Math.min(Math.max(days, 0), SCALE_DAYS) / SCALE_DAYS;

  return (
    // Wraps the text under the bar in narrow places, such as the item page on a phone.
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      <div
        className={cn(
          'relative h-1.5 w-24 shrink-0 rounded-full bg-secondary',
          status === 'expired' && 'bg-destructive/15',
        )}
        aria-hidden
      >
        <span
          className={cn(
            'absolute inset-y-0 left-0 rounded-full',
            ITEM_STATUS_CONFIG[status].dotClassName,
          )}
          style={{ width: `${fill * 100}%` }}
        />
        {[CRITICAL_DAYS, WARNING_DAYS].map((mark) => (
          <span
            key={mark}
            className="absolute -top-0.5 h-2.5 w-px bg-muted-foreground/40"
            style={{ left: markPosition(mark) }}
          />
        ))}
      </div>
      <span
        className={cn(
          'text-sm whitespace-nowrap tabular-nums',
          status === 'expired' ? 'font-medium text-destructive' : 'text-muted-foreground',
        )}
      >
        {formatDaysLeft(days)}
      </span>
    </div>
  );
}
