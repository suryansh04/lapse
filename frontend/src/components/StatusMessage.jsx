import { cn } from '@/lib/utils';

// One look for empty, error and loading messages, so every page says it the same way.
export function StatusMessage({ title, description, action, tone = 'neutral', className }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center',
        className,
      )}
    >
      <p className={cn('font-medium', tone === 'error' && 'text-destructive')}>{title}</p>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
