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

// The bar shows how much of the next 90 days is left. The marks at 7 and 30 days are where
// an item turns critical and warning, so the reader sees how close it is to the next step.
export function DaysLeftBar({ expiresAt, status, className }) {
  const days = daysUntil(expiresAt);
  const fill = Math.min(Math.max(days, 0), SCALE_DAYS) / SCALE_DAYS;

  return (
    <div className={cn('flex items-center gap-3', className)}>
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
