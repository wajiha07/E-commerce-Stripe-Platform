import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { toast } from '../../store/toast';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}
const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

export function SecurityPage() {
  useDocumentTitle('Security');
  const [form, setForm] = useState({ currentPassword: '', password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const s = strength(form.password);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('New password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setSaving(true);
    try {
      await api('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword: form.currentPassword, password: form.password }),
      });
      setForm({ currentPassword: '', password: '', confirm: '' });
      toast.success('Password changed');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h2>Security</h2>
      <p className="muted">Change your password. You’ll need your current password to confirm.</p>
      <form className="form-grid account-form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="currentPassword">Current password</label>
          <input id="currentPassword" type={show ? 'text' : 'password'} required autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="newPassword">New password</label>
          <input id="newPassword" type={show ? 'text' : 'password'} required minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {form.password ? (
            <div className="pw-meter" aria-live="polite">
              <div className="pw-meter__bars">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={i < s ? `is-on s${s}` : ''} />
                ))}
              </div>
              <span className="hint">{LABELS[s]}</span>
            </div>
          ) : (
            <span className="hint">At least 8 characters. A mix of letters, numbers and symbols is best.</span>
          )}
        </div>
        <div className="field">
          <label htmlFor="confirm">Confirm new password</label>
          <input id="confirm" type={show ? 'text' : 'password'} required autoComplete="new-password" aria-invalid={!!form.confirm && form.confirm !== form.password} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        </div>
        <label className="check">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
        </label>
        {error ? <p className="error-text" role="alert">{error}</p> : null}
        <div>
          <button className="btn" disabled={saving}>
            {saving ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </>
  );
}
