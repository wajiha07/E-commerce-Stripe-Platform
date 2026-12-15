import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from '../store/toast';

export function useWishlist() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const ids = useQuery({
    queryKey: ['wishlist-ids', user?.id],
    queryFn: () => api<string[]>('/wishlist/ids'),
    enabled: !!user,
    staleTime: 60_000,
  });

  const toggle = useMutation({
    mutationFn: ({ productId, saved }: { productId: string; saved: boolean }) =>
      api<string[]>(`/wishlist/${productId}`, { method: saved ? 'DELETE' : 'POST' }),
    onMutate: async ({ productId, saved }) => {
      const key = ['wishlist-ids', user?.id];
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<string[]>(key) || [];
      qc.setQueryData(key, saved ? prev.filter((id) => id !== productId) : [...prev, productId]);
      return { prev };
    },
    onSuccess: (next, { saved }) => {
      qc.setQueryData(['wishlist-ids', user?.id], next);
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      if (saved) toast.info('Removed from wishlist');
      else toast.success('Saved to wishlist', { label: 'View', onClick: () => navigate('/wishlist') });
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx) qc.setQueryData(['wishlist-ids', user?.id], ctx.prev);
      toast.error(e.message);
    },
  });

  const set = new Set(ids.data || []);

  return {
    count: set.size,
    has: (productId: string) => set.has(productId),
    toggle: (productId: string) => {
      if (!user) {
        toast.info('Sign in to save favourites', {
          label: 'Sign in',
          onClick: () => navigate('/login', { state: { from: window.location.pathname } }),
        });
        return;
      }
      toggle.mutate({ productId, saved: set.has(productId) });
    },
  };
}
