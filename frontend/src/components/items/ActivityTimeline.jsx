import { useState } from 'react';
import { useItemActivitiesPage } from '@/api/activities';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { describeActivity } from '@/lib/activities';
import { formatDateTime } from '@/lib/format';

function ActivityPage({ itemId, cursor, isLast, onLoadMore }) {
  const { data, isPending, isError, error } = useItemActivitiesPage(itemId, cursor);

  if (isPending) return <Skeleton className="h-16 rounded-lg" />;
  if (isError) return <p className="text-sm text-destructive">{error.message}</p>;

  return (
    <>
      {data.data.map((activity) => (
        <li key={activity.id} className="relative grid grid-cols-[1rem_1fr] gap-3 pb-6 last:pb-0">
          <span className="relative z-10 mt-1 size-3.5 rounded-full border-2 border-muted-foreground/40 bg-background" />
          <div className="min-w-0">
            <p className="text-sm">{describeActivity(activity)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatDateTime(activity.createdAt)} · {activity.actor?.name ?? 'Lapse (automatic)'}
            </p>
          </div>
        </li>
      ))}
      {isLast && data.meta.hasMore ? (
        <li className="pl-7">
          <Button variant="secondary" size="sm" onClick={() => onLoadMore(data.meta.nextCursor)}>
            Show older
          </Button>
        </li>
      ) : null}
    </>
  );
}

// Each "Show older" adds one cursor page; earlier pages stay cached, so nothing reloads.
export function ActivityTimeline({ itemId }) {
  const [cursors, setCursors] = useState([null]);

  return (
    <ol className="relative before:absolute before:top-2 before:bottom-2 before:left-1.5 before:w-px before:bg-border">
      {cursors.map((cursor, index) => (
        <ActivityPage
          key={cursor ?? 'first'}
          itemId={itemId}
          cursor={cursor}
          isLast={index === cursors.length - 1}
          onLoadMore={(nextCursor) => setCursors((current) => [...current, nextCursor])}
        />
      ))}
    </ol>
  );
}
