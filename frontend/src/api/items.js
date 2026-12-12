import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient, newIdempotencyKey } from '@/lib/httpClient';
import { queryKeys } from './queryKeys';

// Drops empty filters, because the API answers 400 to unknown or empty parameters.
function toItemQueryParams(filters) {
  return Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== '' && value !== null,
    ),
  );
}

export function useItems(filters) {
  const params = toItemQueryParams(filters);
  return useQuery({
    queryKey: queryKeys.items(params),
    queryFn: async () => (await httpClient.get('/items', { params })).data,
    // Keeps the old page on screen while the next page loads, so the table does not flash.
    placeholderData: keepPreviousData,
  });
}

// The ETag travels with the item, so a later change can send If-Match and fail with 412
// instead of overwriting someone else's change.
async function fetchItem(itemId) {
  const response = await httpClient.get(`/items/${itemId}`);
  return { item: response.data.data, etag: response.headers.etag };
}

export function useItem(itemId) {
  return useQuery({ queryKey: queryKeys.item(itemId), queryFn: () => fetchItem(itemId) });
}

function useItemMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useCreateItem() {
  return useItemMutation(async (item) => {
    const response = await httpClient.post('/items', item, {
      headers: { 'Idempotency-Key': newIdempotencyKey() },
    });
    return response.data.data;
  });
}

export function useUpdateItem(itemId) {
  return useItemMutation(async ({ changes, etag }) => {
    const response = await httpClient.patch(`/items/${itemId}`, changes, {
      headers: etag ? { 'If-Match': etag } : {},
    });
    return response.data.data;
  });
}

export function useRenewItem(itemId) {
  return useItemMutation(async ({ renewal, etag }) => {
    const response = await httpClient.post(`/items/${itemId}/renewals`, renewal, {
      headers: { 'Idempotency-Key': newIdempotencyKey(), ...(etag && { 'If-Match': etag }) },
    });
    return response.data.data;
  });
}

export function useArchiveItem(itemId) {
  return useItemMutation(() => httpClient.delete(`/items/${itemId}`));
}

export function useRestoreItem(itemId) {
  return useItemMutation(async ({ etag }) => {
    const response = await httpClient.patch(
      `/items/${itemId}`,
      { archived: false },
      { headers: etag ? { 'If-Match': etag } : {} },
    );
    return response.data.data;
  });
}
