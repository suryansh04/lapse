import { Archive, ArchiveRestore, ExternalLink, Pencil, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useArchiveItem, useItem, useRestoreItem } from '@/api/items';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FormError } from '@/components/forms/FormError';
import { ActivityTimeline } from '@/components/items/ActivityTimeline';
import { DaysLeftBar } from '@/components/items/DaysLeftBar';
import { RenewItemDialog } from '@/components/items/RenewItemDialog';
import { StatusBadge } from '@/components/items/StatusBadge';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { formatDate, formatDateTime } from '@/lib/format';
import { DOMAIN_ITEM_TYPES, ITEM_TYPE_LABELS } from '@/lib/itemTypes';
import { cn } from '@/lib/utils';

function Fact({ label, children }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <div className="mt-2 text-lg font-semibold">{children}</div>
    </div>
  );
}

function Detail({ label, children }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">
        {children ?? <span className="text-muted-foreground">—</span>}
      </dd>
    </div>
  );
}

function ItemActions({ item, etag }) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [openDialog, setOpenDialog] = useState(null);
  const archiveItem = useArchiveItem(item.id);
  const restoreItem = useRestoreItem(item.id);

  if (item.archivedAt) {
    return isAdmin ? (
      <>
        <FormError error={restoreItem.error} />
        <Button
          className="h-10"
          disabled={restoreItem.isPending}
          onClick={() => restoreItem.mutate({ etag })}
        >
          <ArchiveRestore />
          {restoreItem.isPending ? 'Restoring…' : 'Restore'}
        </Button>
      </>
    ) : null;
  }

  return (
    <>
      {isAdmin ? (
        <Button variant="outline" className="h-10" onClick={() => setOpenDialog('archive')}>
          <Archive />
          Archive
        </Button>
      ) : null}
      <Button variant="secondary" className="h-10" asChild>
        <Link to={`/items/${item.id}/edit`}>
          <Pencil />
          Edit
        </Link>
      </Button>
      <Button className="h-10" onClick={() => setOpenDialog('renew')}>
        <RefreshCw />
        Renew
      </Button>

      <RenewItemDialog
        item={item}
        etag={etag}
        open={openDialog === 'renew'}
        onOpenChange={(open) => setOpenDialog(open ? 'renew' : null)}
      />
      <ConfirmDialog
        open={openDialog === 'archive'}
        onOpenChange={(open) => setOpenDialog(open ? 'archive' : null)}
        title={`Archive ${item.name}?`}
        description="Archived items get no alerts and leave the list. An admin can restore them later."
        confirmLabel="Archive"
        isPending={archiveItem.isPending}
        error={archiveItem.error}
        onConfirm={() => archiveItem.mutate(undefined, { onSuccess: () => navigate('/items') })}
      />
    </>
  );
}

export function ItemDetailPage() {
  const { itemId } = useParams();
  const { data, isPending, isError, error } = useItem(itemId);

  if (isPending) {
    return (
      <PageContainer>
        <Skeleton className="h-16 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      </PageContainer>
    );
  }

  if (isError) {
    return (
      <PageContainer>
        <StatusMessage
          tone="error"
          title={error.status === 404 ? 'Item not found' : 'Could not load the item'}
          description={
            error.status === 404 ? 'It may have been removed, or the link is wrong.' : error.message
          }
          action={
            <Button asChild variant="secondary">
              <Link to="/items">Back to items</Link>
            </Button>
          }
        />
      </PageContainer>
    );
  }

  const { item, etag } = data;
  const isDomainType = DOMAIN_ITEM_TYPES.includes(item.type);

  return (
    <PageContainer>
      <div className="flex flex-col gap-4">
        <Link to="/items" className="w-fit text-sm text-muted-foreground hover:text-foreground">
          ← Items
        </Link>
        <PageHeader title={item.name} description={ITEM_TYPE_LABELS[item.type]}>
          <ItemActions item={item} etag={etag} />
        </PageHeader>
        {item.archivedAt ? (
          <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground">
            Archived on {formatDate(item.archivedAt)}. It gets no alerts.
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Fact label="Status">
          <StatusBadge status={item.status} />
        </Fact>
        <Fact label="Expires">{formatDate(item.expiresAt)}</Fact>
        <Fact label="Time left">
          <DaysLeftBar expiresAt={item.expiresAt} status={item.status} />
        </Fact>
        <Fact label="Owner">
          {item.owner?.name ?? <span className="text-muted-foreground">No owner</span>}
        </Fact>
      </div>

      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-medium">Details</h2>
          <dl className="divide-y rounded-xl border px-4">
            <Detail label="Identifier">
              {item.identifier ? (
                <span className={cn(isDomainType && 'font-mono')}>{item.identifier}</span>
              ) : null}
            </Detail>
            <Detail label="Provider">{item.provider}</Detail>
            <Detail label="Alerts">
              {item.alertDays.map((day) => `${day}d`).join(', ')} before expiry
            </Detail>
            <Detail label="Renewal link">
              {item.renewalUrl ? (
                <a
                  href={item.renewalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Open renewal page
                  <ExternalLink className="size-3.5" />
                </a>
              ) : null}
            </Detail>
            {item.type === 'ssl_certificate' ? (
              <Detail label="Daily certificate check">
                {item.autoCheck?.enabled
                  ? item.autoCheck.lastCheckedAt
                    ? `On · last check ${formatDateTime(item.autoCheck.lastCheckedAt)}`
                    : 'On · first check tomorrow morning'
                  : 'Off'}
                {item.autoCheck?.lastError ? (
                  <span className="mt-1 block text-destructive">
                    Last check failed: {item.autoCheck.lastError}
                  </span>
                ) : null}
              </Detail>
            ) : null}
            <Detail label="Notes">
              {item.notes ? <span className="whitespace-pre-line">{item.notes}</span> : null}
            </Detail>
          </dl>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-medium">History</h2>
          {/* The route stays mounted between items, so the key starts each history at page 1. */}
          <ActivityTimeline key={item.id} itemId={item.id} />
        </section>
      </div>
    </PageContainer>
  );
}
