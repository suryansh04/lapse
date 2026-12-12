import { useState } from 'react';
import { Link } from 'react-router';
import { useDashboardSummary } from '@/api/dashboard';
import { useItems } from '@/api/items';
import { ExpiryRunway } from '@/components/items/ExpiryRunway';
import { ItemTable } from '@/components/items/ItemTable';
import { ChevronRightIcon } from '@/components/layout/icons';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toDateInputValue } from '@/lib/format';
import { DAY_MS, ITEM_STATUS_CONFIG, RUNWAY_DAYS, RUNWAY_PAST_DAYS } from '@/lib/itemStatus';

function buildMetricCards(summary) {
  const { statusCounts, totalCount, unownedCount } = summary;
  return [
    {
      status: 'expired',
      label: 'Expired',
      value: statusCounts.expired,
      footnote: 'Renew or archive these first',
    },
    {
      status: 'critical',
      label: 'Expire within 7 days',
      value: statusCounts.critical,
      footnote: 'Renew this week',
    },
    {
      status: 'warning',
      label: 'Expire within 30 days',
      value: statusCounts.warning,
      footnote: 'Plan the renewal',
    },
    {
      status: 'ok',
      label: 'Items tracked',
      value: totalCount,
      footnote:
        unownedCount > 0
          ? `${unownedCount} ${unownedCount === 1 ? 'has' : 'have'} no owner`
          : 'Every item has an owner',
    },
  ];
}

function MetricCard({ status, label, value, footnote }) {
  const { icon: Icon, className } = ITEM_STATUS_CONFIG[status];
  return (
    <article className="rounded-xl border bg-card p-3 md:p-4">
      <div className="flex flex-col gap-5 md:gap-8">
        <div className="flex items-center gap-2 md:gap-3">
          <div
            className={`flex size-7 items-center justify-center rounded-lg md:size-8 ${className}`}
          >
            <Icon className="size-3.5 md:size-4" aria-hidden />
          </div>
          <p className="text-xs font-medium text-muted-foreground md:text-sm">{label}</p>
        </div>
        <div className="flex flex-col gap-2 md:gap-3">
          <p className="text-[1.625rem] leading-none font-semibold tabular-nums md:text-[2rem]">
            {value}
          </p>
          <p className="text-xs font-medium text-muted-foreground">{footnote}</p>
        </div>
      </div>
    </article>
  );
}

function OverviewSection({ summaryQuery }) {
  return (
    <section className="flex flex-col gap-8">
      <PageHeader title="Expiry overview" description="See what expires next and who owns it." />

      {summaryQuery.isError ? (
        <StatusMessage
          tone="error"
          title="Could not load the overview"
          description={summaryQuery.error.message}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryQuery.data
            ? buildMetricCards(summaryQuery.data).map((card) => (
                <MetricCard key={card.status} {...card} />
              ))
            : Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-34 rounded-xl" />
              ))}
        </div>
      )}
    </section>
  );
}

function RunwaySection() {
  // Fixed dates keep the query key stable.
  const [dateRange] = useState(() => ({
    expiresAfter: toDateInputValue(Date.now() - RUNWAY_PAST_DAYS * DAY_MS),
    expiresBefore: toDateInputValue(Date.now() + RUNWAY_DAYS * DAY_MS),
  }));
  const { data, isPending, isError, error } = useItems({
    ...dateRange,
    sort: 'expiresAt',
    limit: 100,
  });
  const items = data?.data ?? [];
  const total = data?.meta.total ?? 0;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-medium">Next {RUNWAY_DAYS} days</h2>

      <div className="relative overflow-hidden rounded-3xl border bg-secondary dark:bg-card/40">
        <div className="pipeline-dots absolute inset-0" />

        <div className="absolute top-4 left-4 z-20 flex items-center gap-0.5">
          <div className="flex h-12 items-center gap-2 rounded-xl border bg-card px-3">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
              <span className="relative size-full rounded-full bg-primary" />
            </span>
            <span className="text-sm font-medium text-primary">
              {total > items.length ? `${items.length} of ${total}` : total} item
              {total === 1 ? '' : 's'} on the runway
            </span>
          </div>
          <div className="hidden h-12 items-center gap-2 rounded-xl border bg-card px-3 text-sm text-muted-foreground sm:flex">
            <span className="size-3 rounded-full border-2 border-muted-foreground" aria-hidden />
            Hollow dot = no owner
          </div>
        </div>

        <div className="no-scrollbar relative overflow-x-auto px-6 pt-20 pb-4">
          {isPending ? (
            <Skeleton className="h-72 min-w-220" />
          ) : isError ? (
            // Never say "nothing expires" when we simply could not ask.
            <StatusMessage
              tone="error"
              className="h-72 justify-center bg-card"
              title="Could not load the runway"
              description={error.message}
            />
          ) : items.length === 0 ? (
            <p className="flex h-72 min-w-220 items-center justify-center text-muted-foreground">
              Nothing expires in the next {RUNWAY_DAYS} days.
            </p>
          ) : (
            <ExpiryRunway items={items} />
          )}
        </div>
      </div>
    </section>
  );
}

function UpcomingSection({ summaryQuery }) {
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-lg font-medium">Expiring next</h2>
          <p className="text-sm text-muted-foreground">
            The next 5 items that have not expired yet
          </p>
        </div>
        <Button variant="secondary" className="gap-1 pr-2 pl-3" asChild>
          <Link to="/items">
            See all
            <ChevronRightIcon className="size-5" />
          </Link>
        </Button>
      </div>
      {summaryQuery.isError ? (
        <StatusMessage
          tone="error"
          title="Could not load upcoming items"
          description={summaryQuery.error.message}
        />
      ) : (
        <ItemTable
          items={summaryQuery.data?.upcoming ?? []}
          isLoading={summaryQuery.isPending}
          emptyMessage="No upcoming expiries. Add an item to start tracking."
        />
      )}
    </section>
  );
}

export function DashboardPage() {
  const summaryQuery = useDashboardSummary();
  return (
    <PageContainer>
      <OverviewSection summaryQuery={summaryQuery} />
      <RunwaySection />
      <UpcomingSection summaryQuery={summaryQuery} />
    </PageContainer>
  );
}
