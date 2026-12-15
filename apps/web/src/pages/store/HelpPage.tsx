import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useSettings } from '../../hooks/useSettings';
import { money } from '../../lib/api';
import { Icon } from '../../components/ui/Icon';

const SIZE_ROWS = [
  ['XS', '32', '24–25', '34–35', '0–2'],
  ['S', '34', '26–27', '36–37', '4–6'],
  ['M', '36', '28–29', '38–39', '8–10'],
  ['L', '38–40', '30–32', '40–42', '12–14'],
  ['XL', '42', '33–35', '43–45', '16'],
];

export function HelpPage() {
  useDocumentTitle('Help & FAQ', 'Shipping, returns, sizing and order help for LUNAIRE.');
  const { freeShippingThreshold, store } = useSettings();
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      if (el.tagName === 'DETAILS') (el as HTMLDetailsElement).open = true;
    }
  }, [hash]);

  const faqs: { id?: string; q: string; a: React.ReactNode }[] = [
    {
      id: 'shipping',
      q: 'How much is shipping and how long does it take?',
      a: (
        <>
          <p>Standard delivery takes 5–7 business days; express takes 2–3 business days. Shipping is complimentary on orders over {money(freeShippingThreshold)}.</p>
          <p>You’ll receive a tracking number by email as soon as your order ships.</p>
        </>
      ),
    },
    {
      id: 'returns',
      q: 'What is your returns policy?',
      a: (
        <>
          <p>Unworn items with original tags can be returned within 30 days of delivery for a full refund to your original payment method.</p>
          <p>Refunds are processed within 5 business days of receiving your return. Final-sale items are marked on the product page.</p>
        </>
      ),
    },
    {
      q: 'Can I change or cancel my order?',
      a: <p>We begin preparing orders quickly. If your order hasn’t shipped yet, contact us as soon as possible and we’ll do our best to help.</p>,
    },
    {
      q: 'How do I track my order?',
      a: (
        <p>
          Signed-in customers can follow progress in <Link to="/orders">Orders</Link>. Guests can use{' '}
          <Link to="/track">Track order</Link> with their order number and email.
        </p>
      ),
    },
    {
      q: 'Which payment methods do you accept?',
      a: <p>All major credit and debit cards via Stripe. Payments are encrypted end to end — we never store your card details.</p>,
    },
    {
      q: 'Do you ship internationally?',
      a: <p>Yes, we ship to most countries. Duties and taxes may apply on delivery depending on your destination.</p>,
    },
    {
      q: 'Can I sell on LUNAIRE?',
      a: (
        <p>
          Yes — independent designers can apply via <Link to="/sell">Sell with us</Link>. Payouts are handled securely through Stripe Connect.
        </p>
      ),
    },
  ];

  return (
    <div className="container page" style={{ maxWidth: 900 }}>
      <p className="badge">Help centre</p>
      <h1 className="page-title">How can we help?</h1>
      <p className="muted">Answers to common questions about orders, delivery and returns.</p>

      <div className="accordion" style={{ marginTop: '2.5rem' }}>
        {faqs.map((f, i) => (
          <details key={i} id={f.id}>
            <summary>
              {f.q} <Icon name="chevronDown" size={18} />
            </summary>
            <div className="accordion__body">{f.a}</div>
          </details>
        ))}
      </div>

      <section id="sizing" style={{ marginTop: '4rem' }}>
        <h2 style={{ fontSize: '2rem', margin: '0 0 0.4rem' }}>Size guide</h2>
        <p className="muted">Measurements in inches. If you’re between sizes, we recommend sizing up for a relaxed fit.</p>
        <div className="table-wrap">
          <table className="table" style={{ marginTop: '1rem' }}>
            <thead>
              <tr>
                <th>Size</th>
                <th>Bust / chest</th>
                <th>Waist</th>
                <th>Hips</th>
                <th>US</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_ROWS.map((r) => (
                <tr key={r[0]}>
                  {r.map((c, i) => (i === 0 ? <th key={i} scope="row">{c}</th> : <td key={i}>{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" style={{ marginTop: '4rem', display: 'grid', gap: '0.5rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.6rem' }}>Still need help?</h2>
        <p className="muted" style={{ margin: 0 }}>Our client care team replies within one business day.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
          {store?.email ? (
            <a className="btn" href={`mailto:${store.email}`}>
              Email {store.email}
            </a>
          ) : null}
          {store?.phone ? (
            <a className="btn btn-outline" href={`tel:${store.phone.replace(/\s/g, '')}`}>
              Call {store.phone}
            </a>
          ) : null}
        </div>
      </section>
    </div>
  );
}
