import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { toast } from '../../store/toast';
import { Stars } from '../../components/ui/Stars';

export function AdminReviews() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const canDelete = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search, 300);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reviews', status, q, page],
    queryFn: () =>
      api<any>(`/admin/reviews?status=${status}&page=${page}&limit=20${q ? `&search=${encodeURIComponent(q)}` : ''}`),
    placeholderData: keepPreviousData,
  });

  const moderate = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      api(`/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ isPublished }) }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['admin-reviews'] });
      toast.success(v.isPublished ? 'Review published' : 'Review hidden');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api(`/admin/reviews/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-reviews'] });
      toast.info('Review deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="admin-page">
      <h1>Reviews</h1>
      <p className="muted">Moderate customer reviews. Hidden reviews don’t count toward product ratings.</p>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', margin: '1rem 0' }}>
        <input
          placeholder="Search by product, email or text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{ maxWidth: 320, flex: 1, padding: '0.6rem 0.75rem', border: '1px solid var(--color-line)' }}
        />
        <div className="tabs" style={{ borderBottom: 0 }}>
          {['all', 'published', 'hidden'].map((s) => (
            <button
              key={s}
              className={status === s ? 'active' : ''}
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
            >
              {s[0].toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="muted">Loading…</p>
      ) : !data?.items?.length ? (
        <p className="muted">No reviews match.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Rating</th>
                <th>Review</th>
                <th>Product</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.items.map((r: any) => (
                <tr key={r.id} style={{ opacity: r.isPublished ? 1 : 0.6 }}>
                  <td><Stars value={r.rating} size={12} /></td>
                  <td style={{ maxWidth: 360 }}>
                    {r.title ? <strong>{r.title}</strong> : null}
                    <div className="muted" style={{ fontSize: '0.85rem' }}>{r.body}</div>
                  </td>
                  <td>
                    <Link to={`/product/${r.product.slug}`} target="_blank" style={{ textDecoration: 'underline' }}>
                      {r.product.name}
                    </Link>
                  </td>
                  <td>
                    {r.user.firstName} {r.user.lastName}
                    <div className="muted" style={{ fontSize: '0.8rem' }}>{r.user.email}</div>
                    {r.isVerified ? <span className="badge">Verified</span> : null}
                  </td>
                  <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td>
                    <span className={`status-pill ${r.isPublished ? 'status-pill--PAID' : 'status-pill--CANCELLED'}`}>
                      {r.isPublished ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-sm btn-outline" onClick={() => moderate.mutate({ id: r.id, isPublished: !r.isPublished })}>
                      {r.isPublished ? 'Hide' : 'Publish'}
                    </button>{' '}
                    {canDelete ? (
                      <button
                        className="btn btn-sm btn-ghost"
                        style={{ color: 'var(--color-sale)' }}
                        onClick={() => window.confirm('Delete this review permanently?') && remove.mutate(r.id)}
                      >
                        Delete
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
