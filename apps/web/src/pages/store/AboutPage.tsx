import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export function AboutPage() {
  useDocumentTitle('About', 'LUNAIRE is a contemporary fashion house making considered pieces with natural fibres and ethical ateliers.');
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 820, textAlign: 'center' }}>
        <p className="badge">Our story</p>
        <h1 className="page-title" style={{ fontSize: 'clamp(2.4rem, 6vw, 4rem)' }}>Quietly composed, made to last.</h1>
        <p className="muted" style={{ fontSize: '1.1rem', maxWidth: '56ch', margin: '1rem auto 0' }}>
          LUNAIRE began with a simple idea: fewer, better pieces. We work with family-run ateliers and natural fibres to make
          clothing that feels as good in ten years as it does today.
        </p>
      </div>
      <div className="container" style={{ marginTop: '3rem' }}>
        <img
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=80"
          alt="Inside the LUNAIRE atelier"
          style={{ width: '100%', aspectRatio: '21 / 9', objectFit: 'cover' }}
          loading="lazy"
        />
      </div>
      <div className="container" style={{ display: 'grid', gap: '2rem', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', marginTop: '3.5rem' }}>
        {[
          ['Considered materials', 'Wool, silk, linen and organic cotton, chosen for how they wear, wash and age.'],
          ['Ethical ateliers', 'Small partners we know by name, paid fairly, audited annually.'],
          ['Independent designers', 'Our marketplace gives emerging labels a home — and fair payouts through Stripe Connect.'],
        ].map(([t, d]) => (
          <div key={t}>
            <h2 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem' }}>{t}</h2>
            <p className="muted" style={{ margin: 0 }}>{d}</p>
          </div>
        ))}
      </div>
      <div className="container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <Link className="btn btn-lg" to="/shop">
          Explore the collection
        </Link>
      </div>
    </div>
  );
}
