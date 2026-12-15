import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { api, money } from '../../lib/api';
import { getGuestId } from '../../lib/guest';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../hooks/useCart';
import { useSettings } from '../../hooks/useSettings';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAddresses } from '../account/AddressesPage';
import { COUNTRIES } from '../../components/AddressForm';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Skeleton';
import { Icon } from '../../components/ui/Icon';
import './CheckoutPage.css';

type ShippingMethod = { id: string; name: string; description?: string; price: string | number; estimatedDaysMin: number; estimatedDaysMax: number };

function MockPayButton({ orderId }: { orderId: string }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setLoading(true);
    setError('');
    try {
      await api('/payments/mock-confirm', { method: 'POST', body: JSON.stringify({ orderId }), auth: false });
      navigate(`/order/confirmation/${orderId}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="checkout__mock">
      <div className="notice notice--info">
        <Icon name="alert" size={18} />
        <span>Stripe test keys aren’t configured, so this environment uses a mock payment. No card is charged.</span>
      </div>
      <button className="btn btn-lg btn-block" onClick={confirm} disabled={loading}>
        {loading ? 'Confirming…' : 'Confirm mock payment'}
      </button>
      {error ? <p className="error-text">{error}</p> : null}
    </div>
  );
}

function StripePayForm({ orderId, total }: { orderId: string; total: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function pay(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setError('');
    const result = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: `${window.location.origin}/order/confirmation/${orderId}` },
    });
    if (result.error) {
      setError(result.error.message || 'Payment failed');
      setLoading(false);
      return;
    }
    navigate(`/order/confirmation/${orderId}`);
  }

  return (
    <form onSubmit={pay} className="form-grid">
      <PaymentElement />
      <button className="btn btn-lg btn-block" disabled={!stripe || loading}>
        <Icon name="lock" size={16} /> {loading ? 'Processing…' : `Pay ${money(total)}`}
      </button>
      {error ? <p className="error-text" role="alert">{error}</p> : null}
    </form>
  );
}

const EMPTY_ADDRESS = {
  shippingLine1: '',
  shippingLine2: '',
  shippingCity: '',
  shippingState: '',
  shippingPostal: '',
  shippingCountry: 'US',
};

export function CheckoutPage() {
  useDocumentTitle('Checkout');
  const { user } = useAuth();
  const guestId = getGuestId();
  const cart = useCart();
  const { freeShippingThreshold, data: settings } = useSettings();
  const taxRate = Number(settings?.shipping_defaults?.taxRate ?? 0.08);
  const shipping = useQuery({
    queryKey: ['shipping'],
    queryFn: () => api<ShippingMethod[]>('/shipping/methods', { auth: false }),
  });
  const addresses = useAddresses(!!user);

  const [form, setForm] = useState({
    email: user?.email || '',
    shippingName: user ? `${user.firstName} ${user.lastName}` : '',
    shippingPhone: user?.phone || '',
    ...EMPTY_ADDRESS,
    shippingMethodId: '',
    couponCode: '',
  });
  const [addressId, setAddressId] = useState<string>('');
  const [saveAddress, setSaveAddress] = useState(true);
  const [discount, setDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState('');
  const [couponError, setCouponError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payment, setPayment] = useState<{
    orderId: string;
    clientSecret: string;
    publishableKey: string;
    mock?: boolean;
    total: number;
  } | null>(null);

  // Prefill from user and default saved address once loaded
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      email: f.email || user.email,
      shippingName: f.shippingName || `${user.firstName} ${user.lastName}`,
      shippingPhone: f.shippingPhone || user.phone || '',
    }));
  }, [user]);

  useEffect(() => {
    const list = addresses.data || [];
    if (!list.length || addressId) return;
    const def = list.find((a) => a.isDefault) || list[0];
    applyAddress(def.id!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addresses.data]);

  function applyAddress(id: string) {
    setAddressId(id);
    if (id === 'new') {
      setForm((f) => ({ ...f, ...EMPTY_ADDRESS }));
      return;
    }
    const a = addresses.data?.find((x) => x.id === id);
    if (!a) return;
    setForm((f) => ({
      ...f,
      shippingLine1: a.line1,
      shippingLine2: a.line2 || '',
      shippingCity: a.city,
      shippingState: a.state || '',
      shippingPostal: a.postalCode,
      shippingCountry: a.country,
    }));
  }

  const methods = shipping.data || [];
  const methodId = form.shippingMethodId || methods[0]?.id || '';
  const subtotal = cart.data?.subtotal || 0;
  const merchandise = subtotal - discount;
  const cheapestPaid = methods.filter((m) => Number(m.price) > 0).sort((a, b) => Number(a.price) - Number(b.price))[0];
  const qualifies = freeShippingThreshold > 0 && merchandise >= freeShippingThreshold;
  const priceFor = (m?: ShippingMethod) => (!m ? 0 : qualifies && m.id === cheapestPaid?.id ? 0 : Number(m.price));
  const shipPrice = priceFor(methods.find((m) => m.id === methodId));
  const tax = Math.round(merchandise * taxRate * 100) / 100;
  const total = Math.round((merchandise + shipPrice + tax) * 100) / 100;

  const stripePromise = useMemo(() => {
    if (!payment?.publishableKey || payment.publishableKey.includes('placeholder')) return null;
    return loadStripe(payment.publishableKey);
  }, [payment]);

  async function applyCoupon() {
    setCouponError('');
    if (!form.couponCode.trim()) return;
    try {
      const res = await api<{ discountAmount: number }>('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: form.couponCode.trim(), subtotal }),
        auth: false,
      });
      setDiscount(res.discountAmount);
      setCouponApplied(form.couponCode.trim().toUpperCase());
    } catch (e) {
      setDiscount(0);
      setCouponApplied('');
      setCouponError((e as Error).message);
    }
  }

  function removeCoupon() {
    setDiscount(0);
    setCouponApplied('');
    setForm((f) => ({ ...f, couponCode: '' }));
  }

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { couponCode, ...rest } = form;
      const res = await api<any>('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          ...rest,
          shippingLine2: rest.shippingLine2 || undefined,
          shippingState: rest.shippingState || undefined,
          shippingPhone: rest.shippingPhone || undefined,
          shippingMethodId: methodId,
          guestId,
          couponCode: couponApplied || undefined,
        }),
      });
      sessionStorage.setItem('lunaire_checkout_email', form.email);
      if (user && saveAddress && (addressId === 'new' || !addresses.data?.length)) {
        api('/users/me/addresses', {
          method: 'POST',
          body: JSON.stringify({
            line1: form.shippingLine1,
            line2: form.shippingLine2 || undefined,
            city: form.shippingCity,
            state: form.shippingState || undefined,
            postalCode: form.shippingPostal,
            country: form.shippingCountry,
          }),
        }).catch(() => undefined);
      }
      setPayment({
        orderId: res.order.id,
        clientSecret: res.clientSecret,
        publishableKey: res.publishableKey || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY,
        mock: res.clientSecret?.includes('_secret_mock'),
        total: Number(res.order.total ?? total),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.isLoading) return <PageLoader />;

  if (!cart.data?.items?.length && !payment) {
    return (
      <div className="container">
        <EmptyState icon="bag" title="Your bag is empty" action={<Link className="btn" to="/shop">Continue shopping</Link>}>
          Add something you love, then come back to check out.
        </EmptyState>
      </div>
    );
  }

  if (cart.data?.multiSeller && !payment) {
    return (
      <div className="container">
        <EmptyState icon="alert" title="One seller per checkout" action={<Link className="btn" to="/cart">Review bag</Link>}>
          Your bag has items from multiple sellers. Remove items until one seller remains, then check out.
        </EmptyState>
      </div>
    );
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const showAddressFields = !user || !addresses.data?.length || addressId === 'new';

  return (
    <div className="container page checkout">
      <header className="checkout__head">
        <h1 className="page-title">Checkout</h1>
        <ol className="checkout__steps" aria-label="Checkout progress">
          <li className="is-done">Bag</li>
          <li className={payment ? 'is-done' : 'is-current'}>Details</li>
          <li className={payment ? 'is-current' : ''}>Payment</li>
        </ol>
      </header>

      <div className="checkout__grid">
        <div>
          {!payment ? (
            <form onSubmit={placeOrder} className="checkout__form">
              {!user ? (
                <div className="notice notice--info">
                  <Icon name="user" size={18} />
                  <span>
                    Have an account?{' '}
                    <Link to="/login" state={{ from: '/checkout' }} style={{ textDecoration: 'underline' }}>
                      Sign in
                    </Link>{' '}
                    for faster checkout — or continue as a guest.
                  </span>
                </div>
              ) : null}

              <fieldset>
                <legend>Contact</legend>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
                  </div>
                  <div className="field">
                    <label htmlFor="shippingPhone">Phone (for delivery updates)</label>
                    <input id="shippingPhone" type="tel" autoComplete="tel" value={form.shippingPhone} onChange={set('shippingPhone')} />
                  </div>
                </div>
              </fieldset>

              <fieldset>
                <legend>Shipping address</legend>
                {user && addresses.data?.length ? (
                  <div className="checkout__saved">
                    {addresses.data.map((a) => (
                      <label key={a.id} className={`checkout__option ${addressId === a.id ? 'is-active' : ''}`}>
                        <input type="radio" name="address" checked={addressId === a.id} onChange={() => applyAddress(a.id!)} />
                        <span>
                          <strong>{a.label || 'Saved address'}</strong>
                          {a.isDefault ? <span className="muted"> · Default</span> : null}
                          <br />
                          <span className="muted">
                            {a.line1}
                            {a.line2 ? `, ${a.line2}` : ''}, {a.city} {a.postalCode}, {a.country}
                          </span>
                        </span>
                      </label>
                    ))}
                    <label className={`checkout__option ${addressId === 'new' ? 'is-active' : ''}`}>
                      <input type="radio" name="address" checked={addressId === 'new'} onChange={() => applyAddress('new')} />
                      <span>
                        <strong>Use a new address</strong>
                      </span>
                    </label>
                  </div>
                ) : null}

                <div className="field">
                  <label htmlFor="shippingName">Full name</label>
                  <input id="shippingName" required autoComplete="name" value={form.shippingName} onChange={set('shippingName')} />
                </div>

                {showAddressFields ? (
                  <>
                    <div className="field">
                      <label htmlFor="shippingLine1">Street address</label>
                      <input id="shippingLine1" required autoComplete="address-line1" value={form.shippingLine1} onChange={set('shippingLine1')} />
                    </div>
                    <div className="field">
                      <label htmlFor="shippingLine2">Apartment, suite (optional)</label>
                      <input id="shippingLine2" autoComplete="address-line2" value={form.shippingLine2} onChange={set('shippingLine2')} />
                    </div>
                    <div className="form-row form-row--3">
                      <div className="field">
                        <label htmlFor="shippingCity">City</label>
                        <input id="shippingCity" required autoComplete="address-level2" value={form.shippingCity} onChange={set('shippingCity')} />
                      </div>
                      <div className="field">
                        <label htmlFor="shippingState">State / region</label>
                        <input id="shippingState" autoComplete="address-level1" value={form.shippingState} onChange={set('shippingState')} />
                      </div>
                      <div className="field">
                        <label htmlFor="shippingPostal">Postal code</label>
                        <input id="shippingPostal" required autoComplete="postal-code" value={form.shippingPostal} onChange={set('shippingPostal')} />
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="shippingCountry">Country</label>
                      <select id="shippingCountry" autoComplete="country" value={form.shippingCountry} onChange={set('shippingCountry')}>
                        {COUNTRIES.map(([code, name]) => (
                          <option key={code} value={code}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {user ? (
                      <label className="check">
                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                        Save this address for next time
                      </label>
                    ) : null}
                  </>
                ) : null}
              </fieldset>

              <fieldset>
                <legend>Delivery method</legend>
                <div className="checkout__saved">
                  {methods.map((m) => {
                    const p = priceFor(m);
                    return (
                      <label key={m.id} className={`checkout__option ${methodId === m.id ? 'is-active' : ''}`}>
                        <input type="radio" name="shipping" checked={methodId === m.id} onChange={() => setForm({ ...form, shippingMethodId: m.id })} />
                        <span style={{ flex: 1 }}>
                          <strong>{m.name}</strong>
                          <br />
                          <span className="muted">
                            {m.estimatedDaysMin}–{m.estimatedDaysMax} business days
                          </span>
                        </span>
                        <strong>{p === 0 ? 'Free' : money(p)}</strong>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {error ? (
                <p className="error-text" role="alert">
                  {error}
                </p>
              ) : null}
              <button className="btn btn-lg btn-block" type="submit" disabled={submitting || !methodId}>
                {submitting ? 'Securing your order…' : 'Continue to payment'}
              </button>
              <p className="muted checkout__fine">
                By placing your order you agree to our terms. Your stock is reserved once you continue to payment.
              </p>
            </form>
          ) : (
            <div className="checkout__form">
              <fieldset>
                <legend>Payment</legend>
                <p className="muted" style={{ marginTop: 0 }}>
                  <Icon name="lock" size={14} style={{ verticalAlign: '-2px' }} /> Encrypted and processed by Stripe. We never store card numbers.
                </p>
                {payment.mock || !stripePromise ? (
                  <MockPayButton orderId={payment.orderId} />
                ) : (
                  <Elements stripe={stripePromise} options={{ clientSecret: payment.clientSecret, appearance: { theme: 'flat', variables: { colorPrimary: '#3d4a2c', fontFamily: 'DM Sans, system-ui, sans-serif', borderRadius: '2px' } } }}>
                    <StripePayForm orderId={payment.orderId} total={payment.total} />
                  </Elements>
                )}
              </fieldset>
              <div className="panel checkout__ship-to">
                <span className="filters__title">Shipping to</span>
                <span>
                  {form.shippingName}, {form.shippingLine1}, {form.shippingCity} {form.shippingPostal}, {form.shippingCountry}
                </span>
              </div>
            </div>
          )}
        </div>

        <aside className="checkout__summary panel">
          <h2>Order summary</h2>
          <ul className="checkout__lines">
            {(cart.data?.items || []).map((item) => (
              <li key={item.id}>
                <span className="checkout__thumb">
                  {item.product.imageUrl ? <img src={item.product.imageUrl} alt="" /> : null}
                  <span className="checkout__qty">{item.quantity}</span>
                </span>
                <span>
                  <strong>{item.product.name}</strong>
                  <span className="muted">
                    {item.color} · {item.size}
                  </span>
                </span>
                <span>{money(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          {!payment ? (
            couponApplied ? (
              <div className="checkout__coupon-applied">
                <span>
                  <Icon name="check" size={14} /> <strong>{couponApplied}</strong> applied
                </span>
                <button className="btn-link" onClick={removeCoupon}>
                  Remove
                </button>
              </div>
            ) : (
              <div className="checkout__coupon">
                <label htmlFor="coupon" className="sr-only">
                  Discount code
                </label>
                <input
                  id="coupon"
                  value={form.couponCode}
                  onChange={set('couponCode')}
                  placeholder="Discount code"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      applyCoupon();
                    }
                  }}
                />
                <button type="button" className="btn btn-outline" onClick={applyCoupon}>
                  Apply
                </button>
              </div>
            )
          ) : null}
          {couponError ? <p className="error-text" style={{ margin: 0 }}>{couponError}</p> : null}

          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{money(subtotal)}</dd>
            </div>
            {discount ? (
              <div>
                <dt>Discount</dt>
                <dd style={{ color: 'var(--color-olive)' }}>−{money(discount)}</dd>
              </div>
            ) : null}
            <div>
              <dt>Shipping</dt>
              <dd>{shipPrice === 0 ? 'Free' : money(shipPrice)}</dd>
            </div>
            <div>
              <dt>Estimated tax</dt>
              <dd>{money(tax)}</dd>
            </div>
            <div className="totals__grand">
              <dt>Total</dt>
              <dd>{money(payment?.total ?? total)}</dd>
            </div>
          </dl>
          {!qualifies && freeShippingThreshold > 0 ? (
            <p className="muted checkout__fine">Add {money(freeShippingThreshold - merchandise)} more for free standard shipping.</p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
