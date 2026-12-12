import { useMutation } from '@tanstack/react-query';
import { httpClient } from '@/lib/httpClient';

// A mutation, not a query: it runs only when the user clicks, and the API rate-limits it.
export function useSslCertificateLookup() {
  return useMutation({
    mutationFn: async (domain) =>
      (await httpClient.get(`/ssl-certificates/${encodeURIComponent(domain)}`)).data.data,
  });
}
