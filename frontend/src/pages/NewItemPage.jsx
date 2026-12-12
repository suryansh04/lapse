import { useNavigate } from 'react-router';
import { useCreateItem } from '@/api/items';
import { ItemForm } from '@/components/items/ItemForm';
import { PageContainer } from '@/components/PageContainer';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/hooks/useAuth';

export function NewItemPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const createItem = useCreateItem();

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader title="Add item" description="Lapse alerts the owner before it expires." />
      <ItemForm
        currentUserId={user.id}
        submitLabel="Add item"
        isSubmitting={createItem.isPending}
        error={createItem.error}
        onSubmit={(body) =>
          createItem.mutate(body, {
            onSuccess: (item) => navigate(`/items/${item.id}`, { replace: true }),
          })
        }
        onCancel={() => navigate(-1)}
      />
    </PageContainer>
  );
}
