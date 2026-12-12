import { ITEM_STATUS_CONFIG } from '@/lib/itemStatus';
import { cn } from '@/lib/utils';

// The badge shape from the Watermelon Astrix status badges.
export function StatusBadge({ status, className }) {
  const { label, className: toneClassName, icon: Icon } = ITEM_STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        'inline-flex h-7.5 items-center gap-2 rounded-xl py-1 pr-4 pl-3 text-sm font-medium',
        toneClassName,
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </span>
  );
}
