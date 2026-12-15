import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, money } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageLoader } from '../../components/ui/Skeleton';
import { Icon } from '../../components/ui/Icon';
import { OrderTimeline } from './OrderDetailPage';
import '../account/Account.css';

export function OrderConfirmationPage() {
  useDocumentTitle('Order confirmed');
  const { id } = useParams();
  const { user } = useAuth();
  const email = sessionStorage.getItem('lunaire_checkout_email') || '';
  const { data, isLoading } = useQuery({
    queryKey: ['order-confirmation', id, email],
    queryFn: () => api<any>(`/orders/confirmation/${id}${email ? `?email=${encodeURIComponent(email)}` : ''}`),
    retry: 2,
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="container page" style={{ maxWidth: 760 }}>
      <div style={{ textAlign: 'center' }}>
        <span className="empty-state__icon" style={{ margin: '0 auto 1rem', background: '#dfe6d3' }}>
          <Icon name="check" size={30} />
        </span>
        <p className="badge">Thank you{user ? `, ${user.firstName}` : ''}</p>
        <h1 className="page-title">Your order is confirmed</h1>
        {data ? (
          <p className="muted">
            Order <strong style={{ color: 'var(--color-ink)' }}>{data.orderNumber}</strong> · A confirmation has been sent to {data.email}
          </p>
        ) : null}
      </div>

      {data ? (
        <>
          <OrderTimeline status={data.status} />
          <div className="panel">
            <ul className="order-items" style={{ borderTop: 0 }}>
              {data.items.map((item: any) => (
                <li key={item.id}>
                  {item.imageUrl ? <img src={item.imageUrl} alt="" /> : <span className="ph" />}
                  <div>
                    <strong style={{ fontWeight: 500 }}>{item.productName}</strong>
                    <p className="muted">
                      {item.color} · {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                  <span>{money(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="totals" style={{ marginTop: '1rem' }}>
              <div className="totals__grand">
                <dt>Total</dt>
                <dd>{money(data.total)}</dd>
              </div>
            </dl>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', marginTop: '2rem', flexWrap: 'wrap' }}>
            {user ? (
              <Link className="btn" to={`/orders/${data.id}`}>
                View order
              </Link>
            ) : (
              <Link className="btn" to="/track">
                Track your order
              </Link>
            )}
            <Link className="btn btn-outline" to="/shop">
              Continue shopping
            </Link>
          </div>
          {!user ? (
            <p className="muted" style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem' }}>
              <Link to="/register" style={{ textDecoration: 'underline' }}>Create an account</Link> to track orders and save your details for next time.
            </p>
          ) : null}
        </>
      ) : (
        <p style={{ textAlign: 'center' }}>
          Your payment is being processed. You can <Link to="/track" style={{ textDecoration: 'underline' }}>track your order</Link> using your order number.
        </p>
      )}
    </div>
  );
}
