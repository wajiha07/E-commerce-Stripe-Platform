import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { ProductCard } from '../../components/ProductCard';
import { ProductGridSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';

export function WishlistPage() {
  useDocumentTitle('Wishlist');
  const { user, loading } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist', user?.id],
    queryFn: () => api<any[]>('/wishlist'),
    enabled: !!user,
  });

  if (!loading && !user) {
    return (
      <div className="container">
        <EmptyState
          icon="heart"
          title="Save your favourites"
          action={
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link className="btn" to="/login" state={{ from: '/wishlist' }}>Sign in</Link>
              <Link className="btn btn-outline" to="/register">Create account</Link>
            </div>
          }
        >
          Sign in to keep a wishlist that follows you across devices.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">Wishlist</h1>
      <p className="muted" style={{ marginBottom: '2rem' }}>
        {data ? `${data.length} saved item${data.length === 1 ? '' : 's'}` : ' '}
      </p>
      {isLoading || loading ? (
        <ProductGridSkeleton />
      ) : !data?.length ? (
        <EmptyState icon="heart" title="Nothing saved yet" action={<Link className="btn" to="/shop">Explore the collection</Link>}>
          Tap the heart on any product to save it here.
        </EmptyState>
      ) : (
        <div className="grid-products">
          {data.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
