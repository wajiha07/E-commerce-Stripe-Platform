import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, money } from '../../lib/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { Icon } from '../../components/ui/Icon';

export function OrdersPage() {
  useDocumentTitle('Orders');
  const { data, isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api<any[]>('/orders/mine'),
  });

  return (
    <>
      <h2>Orders</h2>
      <p className="muted">Track, review and manage your purchases.</p>
      {isLoading ? (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} style={{ height: 76 }} />
          ))}
        </div>
      ) : !data?.length ? (
        <EmptyState icon="package" title="No orders yet" action={<Link className="btn" to="/shop">Start shopping</Link>}>
          When you place an order, it will appear here.
        </EmptyState>
      ) : (
        <ul className="order-list">
          {data.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="order-row">
                <div>
                  <strong>{o.orderNumber}</strong>
                  <div className="muted">
                    Placed {new Date(o.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                    {o.items?.length ? ` · ${o.items.length} item${o.items.length === 1 ? '' : 's'}` : ''}
                  </div>
                </div>
                <div className="order-row__right">
                  <span className={`status-pill status-pill--${o.status}`}>{o.status.toLowerCase()}</span>
                  <span>
                    {money(o.total)} <Icon name="chevronRight" size={14} style={{ verticalAlign: 'middle' }} />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
