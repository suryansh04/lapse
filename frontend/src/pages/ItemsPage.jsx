import { useSearchParams } from 'react-router';
import { useDashboardSummary } from '@/api/dashboard';
import { useItems } from '@/api/items';
import { ItemFilters } from '@/components/items/ItemFilters';
import { ItemTable } from '@/components/items/ItemTable';
import { PageContainer } from '@/components/PageContainer';
import { Pagination } from '@/components/Pagination';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';

const PAGE_SIZE = 20;
const FILTER_KEYS = ['q', 'status', 'type', 'owner', 'sort'];

// Filters live in the URL, so a filtered list can be shared, bookmarked and kept on reload.
function readFilters(searchParams) {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
}

export function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const page = Number(searchParams.get('page')) || 1;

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

  return (
    <PageContainer>
      <PageHeader title="Items" description="Everything your team tracks, soonest expiry first." />

      <div className="flex flex-col gap-5">
        <ItemFilters
          filters={filters}
          statusCounts={summary?.statusCounts}
          // A new filter can have fewer pages, so it always starts again at page 1.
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
            isLoading={itemsQuery.isPending}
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
