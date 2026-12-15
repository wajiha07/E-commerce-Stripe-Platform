import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="container empty-state" style={{ minHeight: '60vh', alignContent: 'center' }}>
      <p className="badge">404</p>
      <h1 className="page-title">This page has wandered off</h1>
      <p className="muted">The link may be broken or the page may have moved.</p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link className="btn" to="/">Go home</Link>
        <Link className="btn btn-outline" to="/shop">Shop the collection</Link>
      </div>
    </div>
  );
}
