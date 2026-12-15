import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export function AdminNewsletter() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-newsletter', page],
    queryFn: () => api<any>(`/admin/newsletter?page=${page}`),
    placeholderData: keepPreviousData,
  });

  function exportCsv() {
    const rows = [['email', 'source', 'subscribed_at'], ...(data?.items || []).map((s: any) => [s.email, s.source || '', s.createdAt])];
    const csv = rows.map((r) => r.map((c: string) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `newsletter-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="admin-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <h1>Newsletter</h1>
        <button className="btn btn-sm btn-outline" onClick={exportCsv} disabled={!data?.items?.length}>
          Export CSV
        </button>
      </div>
      <p className="muted">{data ? `${data.total} subscriber${data.total === 1 ? '' : 's'}` : ''}</p>
      {error ? <p className="error-text">{(error as Error).message}</p> : null}
      {isLoading ? (
        <p className="muted">Loading…</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Source</th>
              <th>Subscribed</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((s: any) => (
              <tr key={s.id}>
                <td>{s.email}</td>
                <td>{s.source || '—'}</td>
                <td>{new Date(s.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {data && data.pages > 1 ? (
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginTop: '1rem' }}>
          <button className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {page} of {data.pages}</span>
          <button className="btn btn-sm btn-outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      ) : null}
    </div>
  );
}
