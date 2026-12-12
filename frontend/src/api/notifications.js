import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/lib/httpClient';
import { queryKeys } from './queryKeys';

export function useNotificationsPage({ cursor, unreadOnly = false, limit = 20 } = {}) {
  const params = { limit, ...(cursor && { cursor }), ...(unreadOnly && { unread: 'true' }) };
  return useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: async () => (await httpClient.get('/users/me/notifications', { params })).data,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId) =>
      httpClient.patch(`/users/me/notifications/${notificationId}`, { read: true }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
