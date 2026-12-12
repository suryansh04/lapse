import { useNavigate, useParams } from 'react-router';
import { useItem, useUpdateItem } from '@/api/items';
import { ItemForm } from '@/components/items/ItemForm';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { StatusMessage } from '@/components/StatusMessage';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';

export function EditItemPage() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const itemQuery = useItem(itemId);
  const updateItem = useUpdateItem(itemId);
  const goToItem = () => navigate(`/items/${itemId}`, { replace: true });

  function save(changes) {
    if (Object.keys(changes).length === 0) return goToItem();
    updateItem.mutate({ changes, etag: itemQuery.data.etag }, { onSuccess: goToItem });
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
        <ItemForm
          item={itemQuery.data.item}
          currentUserId={user.id}
          submitLabel="Save changes"
          isSubmitting={updateItem.isPending}
          error={
            updateItem.error?.code === 'PRECONDITION_FAILED'
              ? {
                  ...updateItem.error,
                  message:
                    'Someone changed this item after you opened it. Reload the page to see their change.',
                }
              : updateItem.error
          }
          onSubmit={save}
          onCancel={goToItem}
        />
      )}
    </PageContainer>
  );
}
