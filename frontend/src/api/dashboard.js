import { useQuery } from '@tanstack/react-query';
import { httpClient } from '@/lib/httpClient';
import { queryKeys } from './queryKeys';

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => (await httpClient.get('/dashboard')).data.data,
  });
}
