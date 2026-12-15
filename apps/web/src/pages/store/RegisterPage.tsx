import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { toast } from '../../store/toast';
import { Icon } from '../../components/ui/Icon';
import './Auth.css';

export function RegisterPage() {
  useDocumentTitle('Create account');
  const { register, user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/shop';
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user && !submitting) return <Navigate to="/account" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const u = await register({ ...form, email: form.email.trim() });
      toast.success(`Welcome to LUNAIRE, ${u.firstName}`);
      navigate(from, { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="auth">
      <div className="auth__media">
        <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1400&q=80" alt="" />
        <p className="auth__quote">Join the house — early access, private sales, and pieces made to last.</p>
      </div>
      <div className="auth__panel">
        <div className="auth__card">
          <p className="badge">Join LUNAIRE</p>
          <h1>Create account</h1>
          <ul className="auth__perks">
            <li><Icon name="check" size={16} /> Save favourites to your wishlist</li>
            <li><Icon name="check" size={16} /> Faster checkout with saved addresses</li>
            <li><Icon name="check" size={16} /> Track orders and leave reviews</li>
          </ul>
          <form onSubmit={onSubmit} className="form-grid">
            <div className="form-row">
              <div className="field">
                <label htmlFor="firstName">First name</label>
                <input id="firstName" autoComplete="given-name" required maxLength={60} value={form.firstName} onChange={set('firstName')} />
              </div>
              <div className="field">
                <label htmlFor="lastName">Last name</label>
                <input id="lastName" autoComplete="family-name" required maxLength={60} value={form.lastName} onChange={set('lastName')} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
            </div>
            <div className="field auth__pw">
              <label htmlFor="password">Password</label>
              <input id="password" type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={8} maxLength={72} value={form.password} onChange={set('password')} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
            <span className="hint muted" style={{ fontSize: '0.8rem', marginTop: '-0.4rem' }}>At least 8 characters.</span>
            {error ? <p className="error-text" role="alert">{error}</p> : null}
            <button className="btn btn-lg" type="submit" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>
          <p className="muted">
            Already have an account?{' '}
            <Link to="/login" state={{ from }} style={{ textDecoration: 'underline', color: 'var(--color-ink)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
