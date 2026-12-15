import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from '../store/toast';
import { Stars } from './ui/Stars';
import { Icon } from './ui/Icon';
import './Reviews.css';

type Review = {
  id: string;
  rating: number;
  title?: string | null;
  body: string;
  fit?: string | null;
  isVerified: boolean;
  createdAt: string;
  author: string;
};

type ReviewsResponse = {
  items: Review[];
  total: number;
  page: number;
  pages: number;
  summary: {
    average: number;
    count: number;
    distribution: { rating: number; count: number }[];
    fit: Record<string, number>;
  };
  mine: (Review & { userId: string }) | null;
};

const FIT_LABEL: Record<string, string> = { small: 'Runs small', true: 'True to size', large: 'Runs large' };

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const labels = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          className={(hover || value) >= n ? 'is-on' : ''}
        >
          <Icon name="star" size={26} filled={(hover || value) >= n} />
        </button>
      ))}
      <span className="muted">{labels[hover || value]}</span>
    </div>
  );
}

function ReviewForm({ slug, existing, onDone }: { slug: string; existing: ReviewsResponse['mine']; onDone: () => void }) {
  const qc = useQueryClient();
  const [rating, setRating] = useState(existing?.rating || 0);
  const [title, setTitle] = useState(existing?.title || '');
  const [body, setBody] = useState(existing?.body || '');
  const [fit, setFit] = useState(existing?.fit || '');
  const [error, setError] = useState('');

  const save = useMutation({
    mutationFn: () =>
      api(`/products/${slug}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, title: title || undefined, body, fit: fit || undefined }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', slug] });
      qc.invalidateQueries({ queryKey: ['product', slug] });
      toast.success(existing ? 'Your review was updated' : 'Thank you for your review!');
      onDone();
    },
    onError: (e: Error) => setError(e.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!rating) return setError('Please choose a star rating.');
    if (body.trim().length < 10) return setError('Please write at least 10 characters.');
    save.mutate();
  }

  return (
    <form className="review-form panel" onSubmit={submit}>
      <h3>{existing ? 'Edit your review' : 'Write a review'}</h3>
      <StarInput value={rating} onChange={setRating} />
      <div className="field">
        <label htmlFor="rv-title">Headline (optional)</label>
        <input id="rv-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sum it up in a few words" />
      </div>
      <div className="field">
        <label htmlFor="rv-body">Your review</label>
        <textarea
          id="rv-body"
          rows={4}
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What did you like? How was the fabric, fit and quality?"
        />
        <span className="hint">{body.length}/2000</span>
      </div>
      <div className="field">
        <label>How does it fit?</label>
        <div className="review-form__fit">
          {Object.entries(FIT_LABEL).map(([k, l]) => (
            <button key={k} type="button" className={`chip ${fit === k ? 'is-active' : ''}`} onClick={() => setFit(fit === k ? '' : k)} aria-pressed={fit === k}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {error ? <p className="error-text">{error}</p> : null}
      <div className="review-form__actions">
        <button className="btn" disabled={save.isPending}>
          {save.isPending ? 'Submitting…' : existing ? 'Update review' : 'Submit review'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Reviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const location = useLocation();
  const [sort, setSort] = useState('newest');
  const [limit, setLimit] = useState(5);
  const [writing, setWriting] = useState(false);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['reviews', slug, sort, limit, user?.id],
    queryFn: () => api<ReviewsResponse>(`/products/${slug}/reviews?sort=${sort}&limit=${limit}`),
    placeholderData: (prev) => prev,
  });

  const summary = data?.summary;
  const fitTotal = summary ? Object.values(summary.fit).reduce((a, b) => a + b, 0) : 0;
  const topFit = summary && fitTotal ? Object.entries(summary.fit).sort((a, b) => b[1] - a[1])[0] : null;

  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-title">
      <div className="reviews__head">
        <h2 id="reviews-title">Reviews</h2>
        {!writing ? (
          user ? (
            <button className="btn btn-outline" onClick={() => setWriting(true)}>
              {data?.mine ? 'Edit your review' : 'Write a review'}
            </button>
          ) : (
            <Link className="btn btn-outline" to="/login" state={{ from: location.pathname }}>
              Sign in to write a review
            </Link>
          )
        ) : null}
      </div>

      {writing ? <ReviewForm slug={slug} existing={data?.mine || null} onDone={() => setWriting(false)} /> : null}

      {isLoading ? (
        <p className="muted">Loading reviews…</p>
      ) : !summary?.count ? (
        <div className="reviews__empty">
          <Stars value={0} size={18} label={false} />
          <p className="muted">No reviews yet. Be the first to share your thoughts.</p>
        </div>
      ) : (
        <div className="reviews__layout">
          <aside className="reviews__summary">
            <div className="reviews__score">
              <strong>{summary.average.toFixed(1)}</strong>
              <div>
                <Stars value={summary.average} size={16} />
                <p className="muted">
                  Based on {summary.count} review{summary.count === 1 ? '' : 's'}
                </p>
              </div>
            </div>
            <ul className="reviews__bars">
              {summary.distribution.map((d) => (
                <li key={d.rating}>
                  <span>{d.rating}★</span>
                  <span className="reviews__bar">
                    <span style={{ width: `${summary.count ? (d.count / summary.count) * 100 : 0}%` }} />
                  </span>
                  <span className="muted">{d.count}</span>
                </li>
              ))}
            </ul>
            {topFit ? (
              <div className="reviews__fit">
                <p className="filters__title">Fit</p>
                <div className="reviews__fit-scale">
                  {['small', 'true', 'large'].map((k) => (
                    <span key={k} className={topFit[0] === k ? 'is-active' : ''}>
                      {FIT_LABEL[k]}
                    </span>
                  ))}
                </div>
                <p className="muted">
                  {Math.round((topFit[1] / fitTotal) * 100)}% say it {topFit[0] === 'true' ? 'fits true to size' : `runs ${topFit[0]}`}
                </p>
              </div>
            ) : null}
          </aside>

          <div className="reviews__list">
            <div className="reviews__toolbar">
              <span className="muted">{data!.total} reviews</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort reviews">
                <option value="newest">Most recent</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
              </select>
            </div>
            {data!.items.map((r) => (
              <article key={r.id} className="review">
                <div className="review__top">
                  <Stars value={r.rating} />
                  <time className="muted" dateTime={r.createdAt}>
                    {new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </time>
                </div>
                {r.title ? <h3>{r.title}</h3> : null}
                <p>{r.body}</p>
                <div className="review__meta">
                  <strong>{r.author}</strong>
                  {r.isVerified ? (
                    <span className="review__verified">
                      <Icon name="check" size={12} /> Verified buyer
                    </span>
                  ) : null}
                  {r.fit ? <span className="muted">· {FIT_LABEL[r.fit]}</span> : null}
                </div>
              </article>
            ))}
            {data!.total > data!.items.length ? (
              <button className="btn btn-outline" disabled={isFetching} onClick={() => setLimit((l) => l + 5)}>
                {isFetching ? 'Loading…' : 'Show more reviews'}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
