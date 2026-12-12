import { useQuery } from '@tanstack/react-query';
import { httpClient } from '@/lib/httpClient';
import { queryKeys } from './queryKeys';

// One page per cursor; the page component keeps the list of cursors it has opened.
export function useItemActivitiesPage(itemId, cursor) {
  return useQuery({
    queryKey: [...queryKeys.activities(itemId), cursor ?? 'first'],
    queryFn: async () =>
      (await httpClient.get(`/items/${itemId}/activities`, { params: cursor ? { cursor } : {} }))
        .data,
  });
}
