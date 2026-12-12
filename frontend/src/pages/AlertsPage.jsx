import { BellOff } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useMarkNotificationRead, useNotificationsPage } from '@/api/notifications';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/lib/format';
import { describeNotification } from '@/lib/notifications';
import { cn } from '@/lib/utils';

const FILTERS = [
  { value: false, label: 'All' },
  { value: true, label: 'Unread' },
];

function AlertRow({ notification }) {
  const markAsRead = useMarkNotificationRead();
  const { title, description } = describeNotification(notification);
  const isUnread = !notification.readAt;

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-3">
        <span
          className={cn(
            'mt-2 size-2 shrink-0 rounded-full',
            isUnread ? 'bg-primary' : 'bg-transparent',
          )}
          aria-hidden
        />
        <div className="min-w-0">
          <p className={cn(isUnread ? 'font-semibold' : 'font-normal')}>
            {notification.item ? (
              <Link to={`/items/${notification.item.id}`} className="hover:underline">
                {title}
              </Link>
            ) : (
              title
            )}
          </p>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            {formatRelativeTime(notification.createdAt)}
            {isUnread ? <span className="sr-only"> · unread</span> : null}
          </p>
        </div>
      </div>
      {isUnread ? (
        <Button
          variant="secondary"
          size="sm"
          className="self-start sm:self-auto"
          disabled={markAsRead.isPending}
          onClick={() => markAsRead.mutate(notification.id)}
        >
          Mark as read
        </Button>
      ) : null}
    </li>
  );
}

function AlertsList({ unreadOnly, cursor, isLast, onLoadMore }) {
  const { data, isPending, isError, error } = useNotificationsPage({ cursor, unreadOnly });

  if (isPending) return <Skeleton className="my-4 h-20 rounded-lg" />;
  if (isError)
    return <StatusMessage tone="error" title="Could not load alerts" description={error.message} />;
  if (!cursor && data.data.length === 0) {
    return (
      <StatusMessage
        title={unreadOnly ? 'No unread alerts' : 'No alerts yet'}
        description="Lapse checks every morning and alerts the owner before an item expires."
        action={<BellOff className="size-5 text-muted-foreground" />}
      />
    );
  }

  return (
    <>
      {data.data.map((notification) => (
        <AlertRow key={notification.id} notification={notification} />
      ))}
      {isLast && data.meta.hasMore ? (
        <li className="py-4">
          <Button variant="secondary" onClick={() => onLoadMore(data.meta.nextCursor)}>
            Show older
          </Button>
        </li>
      ) : null}
    </>
  );
}

export function AlertsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [cursors, setCursors] = useState([null]);

  function changeFilter(value) {
    setUnreadOnly(value);
    setCursors([null]);
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Alerts"
        description="Expiry alerts sent to you. Email alerts are set in Settings."
      />

      <div className="flex flex-col gap-2">
        <div className="flex w-fit items-center gap-1 rounded-[calc(var(--radius)+0.125rem)] border bg-secondary p-0.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.label}
              type="button"
              aria-pressed={unreadOnly === filter.value}
              onClick={() => changeFilter(filter.value)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                unreadOnly === filter.value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <ul className="divide-y">
          {cursors.map((cursor, index) => (
            <AlertsList
              key={cursor ?? 'first'}
              unreadOnly={unreadOnly}
              cursor={cursor}
              isLast={index === cursors.length - 1}
              onLoadMore={(nextCursor) => setCursors((current) => [...current, nextCursor])}
            />
          ))}
        </ul>
      </div>
    </PageContainer>
  );
}
