import { useState, type FormEvent } from 'react';
import { api, money } from '../../lib/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { OrderTimeline } from './OrderDetailPage';
import '../account/Account.css';

export function TrackOrderPage() {
  useDocumentTitle('Track your order');
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api(
        `/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&email=${encodeURIComponent(email.trim())}`,
        { auth: false },
      );
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container page" style={{ maxWidth: 640 }}>
      <p className="badge">Order status</p>
      <h1 className="page-title">Track your order</h1>
      <p className="muted">Enter the order number from your confirmation email and the email you used at checkout.</p>
      <form onSubmit={onSubmit} className="form-grid panel" style={{ marginTop: '1.5rem' }}>
        <div className="field">
          <label htmlFor="orderNumber">Order number</label>
          <input id="orderNumber" placeholder="LN-…" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        {error ? <p className="error-text" role="alert">{error}</p> : null}
        <button className="btn btn-lg" type="submit" disabled={loading}>
          {loading ? 'Looking up…' : 'Track order'}
        </button>
      </form>
      {order ? (
        <div className="panel" style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <strong>{order.orderNumber}</strong>
            <span className={`status-pill status-pill--${order.status}`}>{order.status.toLowerCase()}</span>
          </div>
          <OrderTimeline status={order.status} />
          <dl className="totals">
            <div>
              <dt>Total</dt>
              <dd>{money(order.total)}</dd>
            </div>
            {order.trackingNumber ? (
              <div>
                <dt>Tracking number</dt>
                <dd>{order.trackingNumber}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
