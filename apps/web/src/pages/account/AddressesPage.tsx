import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { toast } from '../../store/toast';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AddressForm, COUNTRIES, type Address } from '../../components/AddressForm';
import { Icon } from '../../components/ui/Icon';
import { PageLoader } from '../../components/ui/Skeleton';

export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: ['addresses'],
    queryFn: () => api<Address[]>('/users/me/addresses'),
    enabled,
  });
}

export function AddressesPage() {
  useDocumentTitle('Addresses');
  const qc = useQueryClient();
  const { data, isLoading } = useAddresses();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);

  const save = useMutation({
    mutationFn: (a: Address) => {
      const { id, ...body } = a;
      return id
        ? api(`/users/me/addresses/${id}`, { method: 'PUT', body: JSON.stringify(stripMeta(body)) })
        : api('/users/me/addresses', { method: 'POST', body: JSON.stringify(stripMeta(body)) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Address saved');
      setEditing(null);
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/users/me/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.info('Address removed');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const makeDefault = useMutation({
    mutationFn: (a: Address) =>
      api(`/users/me/addresses/${a.id}`, { method: 'PUT', body: JSON.stringify(stripMeta({ ...a, isDefault: true })) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addresses'] }),
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <PageLoader />;

  return (
    <>
      <h2>Addresses</h2>
      <p className="muted">Save addresses for a faster checkout.</p>

      {editing ? (
        <div className="panel" style={{ maxWidth: 640 }}>
          <h3 style={{ marginTop: 0 }}>{editing === 'new' ? 'Add address' : 'Edit address'}</h3>
          <AddressForm
            initial={editing === 'new' ? null : editing}
            submitting={save.isPending}
            error={save.error?.message}
            onSubmit={(a) => save.mutate(editing === 'new' ? a : { ...a, id: editing.id })}
            onCancel={() => {
              save.reset();
              setEditing(null);
            }}
          />
        </div>
      ) : (
        <div className="address-grid">
          {(data || []).map((a) => (
            <div key={a.id} className="panel address-card">
              <span className="address-card__label">
                <Icon name="mapPin" size={16} /> {a.label || 'Address'}
                {a.isDefault ? <span className="status-pill status-pill--PAID">Default</span> : null}
              </span>
              <span>{a.line1}</span>
              {a.line2 ? <span>{a.line2}</span> : null}
              <span>
                {a.city}
                {a.state ? `, ${a.state}` : ''} {a.postalCode}
              </span>
              <span className="muted">{COUNTRIES.find(([c]) => c === a.country)?.[1] || a.country}</span>
              <div className="address-card__actions">
                <button className="btn-link" onClick={() => setEditing(a)}>Edit</button>
                {!a.isDefault ? (
                  <button className="btn-link" onClick={() => makeDefault.mutate(a)}>Set as default</button>
                ) : null}
                <button
                  className="btn-link"
                  style={{ color: 'var(--color-sale)' }}
                  onClick={() => {
                    if (window.confirm('Remove this address?')) remove.mutate(a.id!);
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {(data?.length || 0) < 10 ? (
            <button className="address-card address-card--add" onClick={() => setEditing('new')}>
              <span style={{ display: 'grid', justifyItems: 'center', gap: '0.4rem' }}>
                <Icon name="plus" size={22} /> Add a new address
              </span>
            </button>
          ) : null}
        </div>
      )}
    </>
  );
}

function stripMeta(a: Partial<Address> & Record<string, unknown>) {
  const { label, line1, line2, city, state, postalCode, country, isDefault } = a;
  return { label: label || undefined, line1, line2: line2 || undefined, city, state: state || undefined, postalCode, country, isDefault };
}
