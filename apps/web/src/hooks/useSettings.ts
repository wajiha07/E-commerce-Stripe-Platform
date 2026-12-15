import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

type PublicSettings = {
  store?: { name?: string; tagline?: string; email?: string; phone?: string; address?: string };
  shipping_defaults?: { freeShippingThreshold?: number; taxRate?: number };
};

export function useSettings() {
  const q = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => api<PublicSettings>('/settings/public', { auth: false }),
    staleTime: 10 * 60_000,
  });
  return {
    ...q,
    freeShippingThreshold: Number(q.data?.shipping_defaults?.freeShippingThreshold ?? 250),
    store: q.data?.store,
  };
}
