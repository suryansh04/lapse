import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // A 4xx won't fix itself, so only retry network and server errors.
      retry: (failureCount, error) =>
        failureCount < 2 && (error.status === 0 || error.status >= 500),
      refetchOnWindowFocus: false,
    },
  },
});
