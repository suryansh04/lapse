import { useNavigate, useParams } from 'react-router';
import { useItem, useUpdateItem } from '@/api/items';
import { ItemForm } from '@/components/items/ItemForm';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';

const PRECONDITION_MESSAGE =
  'Someone changed this item after you opened it. Reload the page to see their change.';

function EditItemForm({ item, etag, onDone }) {
  const { user } = useAuth();
  const updateItem = useUpdateItem(item.id);

  function save(changes) {
    if (Object.keys(changes).length === 0) return onDone();
    updateItem.mutate({ changes, etag }, { onSuccess: onDone });
  }

  return (
    <ItemForm
      item={item}
      currentUserId={user.id}
      submitLabel="Save changes"
      isSubmitting={updateItem.isPending}
      error={
        updateItem.error?.code === 'PRECONDITION_FAILED'
          ? { ...updateItem.error, message: PRECONDITION_MESSAGE }
          : updateItem.error
      }
      onSubmit={save}
      onCancel={onDone}
    />
  );
}

export function EditItemPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const itemQuery = useItem(itemId);
  const goToItem = () => navigate(`/items/${itemId}`, { replace: true });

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
        // The form keeps the values it started with. Keyed by version, it starts again when a
        // newer version loads, so its values and its If-Match always belong to the same version.
        <EditItemForm
          key={itemQuery.data.etag}
          item={itemQuery.data.item}
          etag={itemQuery.data.etag}
          onDone={goToItem}
        />
      )}
    </PageContainer>
  );
}
