import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, money } from '../../lib/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { PageLoader } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';

export const ORDER_STEPS = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const STEP_LABEL: Record<string, string> = {
  PENDING: 'Placed',
  PAID: 'Confirmed',
  PROCESSING: 'Preparing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
};

export function OrderTimeline({ status }: { status: string }) {
  const idx = ORDER_STEPS.indexOf(status);
  if (idx === -1) {
    return (
      <div className="notice notice--warn">
        <Icon name="alert" size={18} /> This order was {status.toLowerCase()}.
      </div>
    );
  }
  return (
    <ol className="timeline" aria-label="Order progress">
      {ORDER_STEPS.map((s, i) => (
        <li key={s} className={`${i <= idx ? 'is-done' : ''} ${i === idx ? 'is-current' : ''}`} aria-current={i === idx ? 'step' : undefined}>
          {STEP_LABEL[s]}
        </li>
      ))}
    </ol>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: () => api<any>(`/orders/mine/${id}`),
  });
  useDocumentTitle(data ? `Order ${data.orderNumber}` : 'Order');

  if (isLoading) return <PageLoader />;
  if (error || !data) {
    return (
      <EmptyState icon="package" title="Order not found" action={<Link className="btn" to="/orders">Back to orders</Link>} />
    );
  }

  return (
    <>
      <Link to="/orders" className="link-arrow" style={{ marginBottom: '1rem' }}>
        <Icon name="chevronLeft" size={16} /> All orders
      </Link>
      <h2 style={{ margin: '0.75rem 0 0.25rem', fontSize: '1.7rem' }}>Order {data.orderNumber}</h2>
      <p className="muted" style={{ margin: 0 }}>
        Placed {new Date(data.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
        {data.trackingNumber ? (
          <>
            {' '}
            · Tracking <strong>{data.trackingNumber}</strong>
          </>
        ) : null}
      </p>

      <OrderTimeline status={data.status} />

      <ul className="order-items">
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

      <div className="order-detail__grid">
        <div className="panel">
          <p className="filters__title" style={{ marginBottom: '0.6rem' }}>Shipping to</p>
          <address style={{ fontStyle: 'normal', lineHeight: 1.7 }}>
            {data.shippingName}
            <br />
            {data.shippingLine1}
            {data.shippingLine2 ? `, ${data.shippingLine2}` : ''}
            <br />
            {data.shippingCity}
            {data.shippingState ? `, ${data.shippingState}` : ''} {data.shippingPostal}
            <br />
            {data.shippingCountry}
          </address>
          {data.shippingMethod ? <p className="muted" style={{ marginBottom: 0 }}>{data.shippingMethod.name} delivery</p> : null}
        </div>
        <div className="panel">
          <p className="filters__title" style={{ marginBottom: '0.6rem' }}>Summary</p>
          <dl className="totals">
            <div><dt>Subtotal</dt><dd>{money(data.subtotal)}</dd></div>
            {Number(data.discountAmount) > 0 ? <div><dt>Discount</dt><dd>−{money(data.discountAmount)}</dd></div> : null}
            <div><dt>Shipping</dt><dd>{Number(data.shippingAmount) ? money(data.shippingAmount) : 'Free'}</dd></div>
            <div><dt>Tax</dt><dd>{money(data.taxAmount)}</dd></div>
            <div className="totals__grand"><dt>Total</dt><dd>{money(data.total)}</dd></div>
          </dl>
        </div>
      </div>
      <p className="muted" style={{ marginTop: '2rem', fontSize: '0.9rem' }}>
        Need help with this order? See our <Link to="/help" style={{ textDecoration: 'underline' }}>Help centre</Link>.
      </p>
    </>
  );
}
