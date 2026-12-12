import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useItem, useUpdateItem } from '@/api/items';
import { ItemForm } from '@/components/items/ItemForm';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';

const PRECONDITION_MESSAGE =
  'Someone changed this item after you opened it. Your edit is not saved. Load their changes, then make your edit again.';

// Save is at the bottom of a long form, so bring the notice into view when it appears.
// Defined outside the component so React calls it once, on mount.
const scrollToNotice = (node) => node?.scrollIntoView({ behavior: 'smooth', block: 'center' });

function ConflictNotice({ onReload }) {
  return (
    <div
      ref={scrollToNotice}
      role="alert"
      className="flex flex-col gap-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
    >
      <p>{PRECONDITION_MESSAGE}</p>
      <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={onReload}>
        Load their changes
      </Button>
    </div>
  );
}

function EditItemForm({ initialItem, initialEtag, onDone, onReload }) {
  const { user } = useAuth();
  // Kept from the first load: the refetch after a 412 must not wipe out what the user typed.
  const [{ item, etag }] = useState({ item: initialItem, etag: initialEtag });
  const updateItem = useUpdateItem(item.id);
  const hasConflict = updateItem.error?.code === 'PRECONDITION_FAILED';

  function save(changes) {
    if (Object.keys(changes).length === 0) return onDone();
    updateItem.mutate({ changes, etag }, { onSuccess: onDone });
  }

  return (
    <div className="flex flex-col gap-4">
      {hasConflict ? <ConflictNotice onReload={onReload} /> : null}
      <ItemForm
        item={item}
        currentUserId={user.id}
        submitLabel="Save changes"
        isSubmitting={updateItem.isPending}
        error={hasConflict ? null : updateItem.error}
        onSubmit={save}
        onCancel={onDone}
      />
    </div>
  );
}

export function EditItemPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const itemQuery = useItem(itemId);
  const [formVersion, setFormVersion] = useState(0);
  const goToItem = () => navigate(`/items/${itemId}`, { replace: true });

  async function reloadForm() {
    await itemQuery.refetch();
    setFormVersion((version) => version + 1);
  }

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader title="Edit item" description={itemQuery.data?.item.name} />
      {itemQuery.isPending ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : itemQuery.isError ? (
        <StatusMessage
          tone="error"
          title="Could not load the item"
          description={itemQuery.error.message}
        />
      ) : (
        // A new key starts the form again from the latest version, only when the user asks.
        <EditItemForm
          key={`${itemId}-${formVersion}`}
          initialItem={itemQuery.data.item}
          initialEtag={itemQuery.data.etag}
          onDone={goToItem}
          onReload={reloadForm}
        />
      )}
    </PageContainer>
  );
}
