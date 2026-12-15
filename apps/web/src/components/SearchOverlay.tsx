import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, money } from '../lib/api';
import { useDebounce } from '../hooks/useDebounce';
import { Icon } from './ui/Icon';
import './SearchOverlay.css';

const SUGGESTIONS = ['Coat', 'Dress', 'Knit', 'Leather', 'Silk', 'Tailoring'];

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState('');
  const debounced = useDebounce(term.trim(), 250);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => api<any>(`/products?search=${encodeURIComponent(debounced)}&limit=6`, { auth: false }),
    enabled: open && debounced.length >= 2,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!term.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(term.trim())}`);
    onClose();
  }

  if (!open) return null;
  const items: any[] = results.data?.items || [];

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search products">
      <div className="search-overlay__backdrop" onClick={onClose} />
      <div className="search-overlay__panel">
        <div className="container">
          <form onSubmit={submit} className="search-overlay__form">
            <Icon name="search" size={22} />
            <input
              ref={inputRef}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search for coats, dresses, knitwear…"
              aria-label="Search"
              type="search"
              autoComplete="off"
            />
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
              <Icon name="close" />
            </button>
          </form>

          <div className="search-overlay__body">
            {debounced.length < 2 ? (
              <div>
                <p className="search-overlay__label">Popular searches</p>
                <div className="search-overlay__chips">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} className="chip" onClick={() => setTerm(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : results.isFetching && !items.length ? (
              <div className="search-overlay__status">
                <span className="spinner spinner--sm" /> Searching…
              </div>
            ) : items.length ? (
              <>
                <p className="search-overlay__label">
                  {results.data.total} result{results.data.total === 1 ? '' : 's'}
                </p>
                <ul className="search-overlay__results">
                  {items.map((p) => (
                    <li key={p.id}>
                      <Link to={`/product/${p.slug}`} onClick={onClose}>
                        {p.images?.[0] ? <img src={p.images[0].url} alt="" /> : <span />}
                        <span>
                          <strong>{p.name}</strong>
                          <span className="muted">{p.category?.name}</span>
                        </span>
                        <span>{money(p.basePrice)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {results.data.total > items.length ? (
                  <button className="btn btn-outline" onClick={submit as any}>
                    See all {results.data.total} results <Icon name="arrowRight" size={16} />
                  </button>
                ) : null}
              </>
            ) : (
              <div className="search-overlay__status">
                No results for “{debounced}”. Try a different word.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
