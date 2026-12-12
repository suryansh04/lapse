import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retrying a 4xx cannot succeed, so only network and server errors are retried.
      retry: (failureCount, error) =>
        failureCount < 2 && (error.status === 0 || error.status >= 500),
      refetchOnWindowFocus: false,
    },
  },
});
