import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getGuestId } from '../lib/guest';
import { useCartUi } from '../store/cart';
import { toast } from '../store/toast';

export type CartItem = {
  id: string;
  quantity: number;
  size: string;
  color: string;
  price: number;
  lineTotal: number;
  stock: number;
  product: { id: string; name: string; slug: string; imageUrl?: string | null };
};

export type Cart = {
  id: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  multiSeller?: boolean;
};

export function useCart() {
  const qc = useQueryClient();
  const { setItemCount } = useCartUi();
  const guestId = getGuestId();

  const query = useQuery({
    queryKey: ['cart'],
    queryFn: () => api<Cart>(`/cart?guestId=${guestId}`),
  });

  useEffect(() => {
    if (query.data) setItemCount(query.data.itemCount || 0);
  }, [query.data, setItemCount]);

  const onCart = (cart: Cart) => {
    qc.setQueryData(['cart'], cart);
    setItemCount(cart.itemCount);
  };
  const onError = (e: Error) => toast.error(e.message);

  const add = useMutation({
    mutationFn: (v: { variantId: string; quantity: number }) =>
      api<Cart>('/cart/items', { method: 'POST', body: JSON.stringify({ ...v, guestId }) }),
    onSuccess: onCart,
    onError,
  });

  const update = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      api<Cart>(`/cart/items/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity, guestId }) }),
    onSuccess: onCart,
    onError,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api<Cart>(`/cart/items/${id}?guestId=${guestId}`, { method: 'DELETE' }),
    onSuccess: onCart,
    onError,
  });

  return { ...query, add, update, remove };
}
