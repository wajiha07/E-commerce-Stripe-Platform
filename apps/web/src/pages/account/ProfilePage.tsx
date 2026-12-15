import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { toast } from '../../store/toast';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export function ProfilePage() {
  useDocumentTitle('My account');
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ firstName: form.firstName, lastName: form.lastName, phone: form.phone || undefined }),
      });
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h2>Profile</h2>
      <p className="muted">Manage your personal details.</p>
      <form className="form-grid account-form" onSubmit={onSubmit}>
        <div className="form-row">
          <div className="field">
            <label htmlFor="firstName">First name</label>
            <input id="firstName" required maxLength={60} autoComplete="given-name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="lastName">Last name</label>
            <input id="lastName" required maxLength={60} autoComplete="family-name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" value={user?.email || ''} disabled />
          <span className="hint">Contact support to change your email address.</span>
        </div>
        <div className="field">
          <label htmlFor="phone">Phone (optional)</label>
          <input id="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        {error ? <p className="error-text">{error}</p> : null}
        <div>
          <button className="btn" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </>
  );
}
