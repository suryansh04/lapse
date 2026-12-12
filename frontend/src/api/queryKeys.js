// One place for query keys, so a mutation can invalidate exactly what it changed.
export const queryKeys = {
  me: ['users', 'me'],
  users: (params) => ['users', 'list', params],
  items: (params) => ['items', 'list', params],
  item: (itemId) => ['items', 'detail', itemId],
  activities: (itemId) => ['items', 'detail', itemId, 'activities'],
  notifications: (params) => ['notifications', params],
  dashboard: ['dashboard'],
};
