import { useNavigate } from 'react-router';
import { useMarkNotificationRead, useNotificationsPage } from '@/api/notifications';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatRelativeTime } from '@/lib/format';
import { describeNotification } from '@/lib/notifications';
import { cn } from '@/lib/utils';
import { BellIcon } from './icons';

export function NotificationsMenu() {
  const navigate = useNavigate();
  const { data, isPending, isError } = useNotificationsPage({ limit: 5 });
  const markAsRead = useMarkNotificationRead();
  const notifications = data?.data ?? [];
  const unreadCount = data?.meta.unreadCount ?? 0;

  function openNotification(notification) {
    if (!notification.readAt) markAsRead.mutate(notification.id);
    if (notification.item) navigate(`/items/${notification.item.id}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        className={buttonVariants({ variant: 'secondary', size: 'icon-lg', className: 'size-10' })}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      >
        <span className="relative">
          <BellIcon className="size-5" />
          {unreadCount > 0 ? (
            <span className="absolute top-0 right-0.5 size-2 rounded-full bg-destructive" />
          ) : null}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={16} className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {isPending || isError || notifications.length === 0 ? (
            <p className="px-2.5 py-6 text-center text-sm text-muted-foreground">
              {isPending ? 'Loading…' : isError ? 'Could not load alerts.' : 'No alerts yet.'}
            </p>
          ) : (
            notifications.map((notification) => {
              const { title, description } = describeNotification(notification);
              return (
                <DropdownMenuItem
                  key={notification.id}
                  className="min-w-0 items-start py-2"
                  onSelect={() => openNotification(notification)}
                >
                  <span
                    className={cn(
                      'mt-2 size-1.5 shrink-0 rounded-full',
                      notification.readAt ? 'bg-transparent' : 'bg-primary',
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <p className={cn(notification.readAt ? 'font-normal' : 'font-semibold')}>
                      {title}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{description}</p>
                    <p className="mt-1 text-xs text-muted-foreground/70">
                      {formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                </DropdownMenuItem>
              );
            })
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="justify-center hover:underline focus:bg-transparent"
          onSelect={() => navigate('/alerts')}
        >
          View all
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
