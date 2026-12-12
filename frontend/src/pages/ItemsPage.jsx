import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { useDashboardSummary } from '@/api/dashboard';
import { useItems } from '@/api/items';
import { ItemFilters } from '@/components/items/ItemFilters';
import { ItemTable } from '@/components/items/ItemTable';
import { PageContainer } from '@/components/PageContainer';
import { Pagination } from '@/components/Pagination';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { PAGE_SIZE } from '@/lib/pagination';

const FILTER_KEYS = ['q', 'status', 'type', 'owner', 'sort'];

function readFilters(searchParams) {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
}

export function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const page = Math.max(Number.parseInt(searchParams.get('page'), 10) || 1, 1);

  const itemsQuery = useItems({ ...filters, page, limit: PAGE_SIZE });
  const { data: summary } = useDashboardSummary();

  function updateSearchParams(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || value === undefined || value === null) next.delete(key);
      else next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  }

  const items = itemsQuery.data?.data ?? [];
  const meta = itemsQuery.data?.meta;
  // Placeholder data still belongs to the previous filter.
  const isPastLastPage =
    Boolean(meta) && !itemsQuery.isPlaceholderData && meta.totalPages > 0 && page > meta.totalPages;

  // The page can disappear (archived item, old link).
  useEffect(() => {
    if (isPastLastPage) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (meta.totalPages === 1) next.delete('page');
          else next.set('page', String(meta.totalPages));
          return next;
        },
        { replace: true },
      );
    }
  }, [isPastLastPage, meta?.totalPages, setSearchParams]);

  return (
    <PageContainer>
      <PageHeader title="Items" description="Everything your team tracks, soonest expiry first." />

      <div className="flex flex-col gap-5">
        <ItemFilters
          filters={filters}
          statusCounts={summary?.statusCounts}
          onChange={(changes) => updateSearchParams({ ...changes, page: '' })}
        />

        {itemsQuery.isError ? (
          <StatusMessage
            tone="error"
            title="Could not load items"
            description={itemsQuery.error.message}
          />
        ) : (
          <ItemTable
            items={items}
            isLoading={itemsQuery.isPending || isPastLastPage}
            emptyMessage={
              Object.values(filters).some(Boolean)
                ? 'No items match these filters.'
                : 'No items yet. Add your first item to start tracking.'
            }
          />
        )}

        {meta && meta.total > 0 ? (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            shownCount={items.length}
            onPageChange={(nextPage) =>
              updateSearchParams({ page: nextPage === 1 ? '' : nextPage })
            }
          />
        ) : null}
      </div>
    </PageContainer>
  );
}
