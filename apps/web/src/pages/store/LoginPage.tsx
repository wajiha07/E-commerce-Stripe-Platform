import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { toast } from '../../store/toast';
import './Auth.css';

const DEMO = [
  ['Customer', 'customer@lunaire.test'],
  ['Seller', 'seller@lunaire.test'],
  ['Admin', 'admin@lunaire.test'],
] as const;

export function LoginPage() {
  useDocumentTitle('Sign in');
  const { login, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user && !submitting) return <Navigate to={from === '/login' ? '/' : from} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const u = await login(email.trim(), password);
      toast.success(`Welcome back, ${u.firstName}`);
      if (['ADMIN', 'MANAGER', 'SUPPORT'].includes(u.role) && from === '/') navigate('/admin');
      else if (u.role === 'SELLER' && from === '/') navigate('/seller');
      else navigate(from, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth__media">
        <img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=80" alt="" />
        <p className="auth__quote">“Style is a way to say who you are without having to speak.”</p>
      </div>
      <div className="auth__panel">
        <div className="auth__card">
          <p className="badge">Welcome back</p>
          <h1>Sign in</h1>
          <form onSubmit={onSubmit} className="form-grid">
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </div>
            <div className="field auth__pw">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
            {error ? <p className="error-text" role="alert">{error}</p> : null}
            <button className="btn btn-lg" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p className="muted">
            New to LUNAIRE?{' '}
            <Link to="/register" state={{ from }} style={{ textDecoration: 'underline', color: 'var(--color-ink)' }}>
              Create an account
            </Link>
          </p>
          {import.meta.env.VITE_SHOW_DEMO_LOGINS !== 'false' ? (
            <div className="auth__demo">
              <span className="muted" style={{ fontSize: '0.82rem' }}>Demo accounts (password: Password123!)</span>
              <div className="auth__demo-list">
                {DEMO.map(([label, demoEmail]) => (
                  <button
                    key={label}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setEmail(demoEmail);
                      setPassword('Password123!');
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
