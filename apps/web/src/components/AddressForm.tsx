import { useState, type FormEvent } from 'react';

export type Address = {
  id?: string;
  label?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state?: string | null;
  postalCode: string;
  country: string;
  isDefault?: boolean;
};

export const COUNTRIES: [string, string][] = [
  ['US', 'United States'],
  ['CA', 'Canada'],
  ['GB', 'United Kingdom'],
  ['AU', 'Australia'],
  ['DE', 'Germany'],
  ['FR', 'France'],
  ['IT', 'Italy'],
  ['ES', 'Spain'],
  ['NL', 'Netherlands'],
  ['IE', 'Ireland'],
  ['JP', 'Japan'],
  ['BD', 'Bangladesh'],
  ['IN', 'India'],
  ['AE', 'United Arab Emirates'],
  ['SG', 'Singapore'],
];

const EMPTY: Address = { label: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'US', isDefault: false };

export function AddressForm({
  initial,
  onSubmit,
  onCancel,
  submitting,
  error,
}: {
  initial?: Address | null;
  onSubmit: (a: Address) => void;
  onCancel: () => void;
  submitting?: boolean;
  error?: string;
}) {
  const [a, setA] = useState<Address>({ ...EMPTY, ...(initial || {}) });
  const set = (k: keyof Address) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      ...a,
      label: a.label || undefined,
      line2: a.line2 || undefined,
      state: a.state || undefined,
    } as Address);
  }

  return (
    <form className="form-grid" onSubmit={submit}>
      <div className="field">
        <label htmlFor="addr-label">Label (optional)</label>
        <input id="addr-label" value={a.label || ''} onChange={set('label')} placeholder="Home, Work…" maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="addr-line1">Street address</label>
        <input id="addr-line1" required value={a.line1} onChange={set('line1')} autoComplete="address-line1" />
      </div>
      <div className="field">
        <label htmlFor="addr-line2">Apartment, suite (optional)</label>
        <input id="addr-line2" value={a.line2 || ''} onChange={set('line2')} autoComplete="address-line2" />
      </div>
      <div className="form-row form-row--3">
        <div className="field">
          <label htmlFor="addr-city">City</label>
          <input id="addr-city" required value={a.city} onChange={set('city')} autoComplete="address-level2" />
        </div>
        <div className="field">
          <label htmlFor="addr-state">State / region</label>
          <input id="addr-state" value={a.state || ''} onChange={set('state')} autoComplete="address-level1" />
        </div>
        <div className="field">
          <label htmlFor="addr-postal">Postal code</label>
          <input id="addr-postal" required minLength={2} value={a.postalCode} onChange={set('postalCode')} autoComplete="postal-code" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="addr-country">Country</label>
        <select id="addr-country" value={a.country} onChange={set('country')} autoComplete="country">
          {COUNTRIES.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <label className="check">
        <input type="checkbox" checked={!!a.isDefault} onChange={(e) => setA({ ...a, isDefault: e.target.checked })} />
        Set as default address
      </label>
      {error ? <p className="error-text">{error}</p> : null}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button className="btn" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save address'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
