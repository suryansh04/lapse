import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient, newIdempotencyKey } from '@/lib/httpClient';
import { queryKeys } from './queryKeys';

export function useUsers(params = {}) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: async () => (await httpClient.get('/users', { params })).data,
    placeholderData: keepPreviousData,
  });
}

// Active users for the owner picker. 100 is the API maximum and enough for one team.
export function useActiveUsers() {
  return useUsers({ isActive: 'true', limit: 100 });
}

function useUserMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      // A deactivated user's items become unowned.
      queryClient.invalidateQueries({ queryKey: ['items'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    },
  });
}

export function useCreateUser() {
  return useUserMutation(async (user) => {
    const response = await httpClient.post('/users', user, {
      headers: { 'Idempotency-Key': newIdempotencyKey() },
    });
    return response.data.data;
  });
}

export function useUpdateUser() {
  return useUserMutation(
    async ({ userId, changes }) => (await httpClient.patch(`/users/${userId}`, changes)).data.data,
  );
}

export function useUpdateMe() {
  return useUserMutation(
    async (changes) => (await httpClient.patch('/users/me', changes)).data.data,
  );
}
