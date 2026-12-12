import { useMutation } from '@tanstack/react-query';
import { httpClient } from '@/lib/httpClient';

export function useSslCertificateLookup() {
  return useMutation({
    mutationFn: async (domain) =>
      (await httpClient.get(`/ssl-certificates/${encodeURIComponent(domain)}`)).data.data,
  });
}
