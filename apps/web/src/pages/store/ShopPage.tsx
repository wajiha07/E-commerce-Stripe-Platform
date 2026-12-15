import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api, money } from '../../lib/api';
import { ProductCard } from '../../components/ProductCard';
import { ProductGridSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { Icon } from '../../components/ui/Icon';
import { useDebounce } from '../../hooks/useDebounce';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import './ShopPage.css';

type Category = { id: string; name: string; slug: string; description?: string; children?: Category[] };
type Facets = { sizes: string[]; colors: { name: string; hex: string | null }[]; price: { min: number; max: number } };

const SORTS = [
  ['newest', 'Newest'],
  ['rating', 'Top rated'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['name', 'Name A–Z'],
] as const;

const TOGGLES = [
  ['inStock', 'In stock only'],
  ['onSale', 'On sale'],
  ['newArrival', 'New arrivals'],
  ['bestseller', 'Best sellers'],
  ['featured', 'Featured'],
] as const;

const PRICE_RANGES = [
  { label: 'Under $100', min: '', max: '100' },
  { label: '$100 – $250', min: '100', max: '250' },
  { label: '$250 – $500', min: '250', max: '500' },
  { label: '$500+', min: '500', max: '' },
];

function FilterGroup({
  title,
  count = 0,
  defaultOpen = true,
  children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen || count > 0);
  return (
    <section className={`filters__group ${open ? 'is-open' : ''}`}>
      <button type="button" className="filters__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>
          {title}
          {count ? <em>{count}</em> : null}
        </span>
        <Icon name="chevronDown" size={16} />
      </button>
      {open ? <div className="filters__body">{children}</div> : null}
    </section>
  );
}

function csv(v: string | null) {
  return (v || '').split(',').filter(Boolean);
}

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState(params.get('search') || '');
  const debouncedSearch = useDebounce(search, 350);
  const [price, setPrice] = useState({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });

  const query = useMemo(() => {
    const q = new URLSearchParams(params);
    if (!q.get('limit')) q.set('limit', '12');
    return q.toString();
  }, [params]);

  const products = useQuery({
    queryKey: ['shop', query],
    queryFn: () => api<any>(`/products?${query}`, { auth: false }),
    placeholderData: keepPreviousData,
  });
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories'),
  });
  const categorySlug = params.get('category') || '';
  const facets = useQuery({
    queryKey: ['facets', categorySlug],
    queryFn: () => api<Facets>(`/products/facets${categorySlug ? `?category=${categorySlug}` : ''}`, { auth: false }),
    staleTime: 5 * 60_000,
  });

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in changes)) next.delete('page');
    setParams(next, { replace: !('page' in changes) && !('category' in changes) });
  }

  // Sync debounced search into URL
  useEffect(() => {
    if ((params.get('search') || '') !== debouncedSearch.trim()) update({ search: debouncedSearch.trim() || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Keep local inputs in sync on back/forward navigation
  useEffect(() => {
    setPrice({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });
    const s = params.get('search') || '';
    // Only overwrite the input when the URL changed independently (e.g. back button),
    // not while the user is mid-typing ahead of the debounce.
    if (s !== debouncedSearch.trim()) setSearch(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    document.body.style.overflow = filtersOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [filtersOpen]);

  function toggleList(key: 'size' | 'color', value: string) {
    const list = csv(params.get(key));
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    update({ [key]: next.join(',') || null });
  }

  const allCats = (categories.data || []).flatMap((c) => [c, ...(c.children || [])]);
  const currentCat = allCats.find((c) => c.slug === categorySlug);
  const parentCat = (categories.data || []).find((c) => c.children?.some((ch) => ch.slug === categorySlug));

  const heading = params.get('search')
    ? `Results for “${params.get('search')}”`
    : currentCat?.name ||
      (params.get('onSale') ? 'Sale' : params.get('newArrival') ? 'New arrivals' : params.get('bestseller') ? 'Best sellers' : 'Shop all');
  useDocumentTitle(heading, currentCat?.description);

  const sizes = csv(params.get('size'));
  const colors = csv(params.get('color'));
  const chips: { label: string; clear: () => void }[] = [
    ...(currentCat ? [{ label: currentCat.name, clear: () => update({ category: null }) }] : []),
    ...(params.get('search') ? [{ label: `“${params.get('search')}”`, clear: () => { setSearch(''); update({ search: null }); } }] : []),
    ...sizes.map((s) => ({ label: `Size ${s}`, clear: () => toggleList('size', s) })),
    ...colors.map((c) => ({ label: c, clear: () => toggleList('color', c) })),
    ...(params.get('minPrice') ? [{ label: `From ${money(params.get('minPrice')!)}`, clear: () => update({ minPrice: null }) }] : []),
    ...(params.get('maxPrice') ? [{ label: `Up to ${money(params.get('maxPrice')!)}`, clear: () => update({ maxPrice: null }) }] : []),
    ...TOGGLES.filter(([k]) => params.get(k) === 'true').map(([k, label]) => ({ label, clear: () => update({ [k]: null }) })),
  ];

  function clearAll() {
    setSearch('');
    const next = new URLSearchParams();
    if (params.get('sort')) next.set('sort', params.get('sort')!);
    setParams(next);
  }

  const page = Number(params.get('page') || 1);
  const pages = products.data?.pages || 1;
  const total = products.data?.total ?? 0;
  const items: any[] = products.data?.items || [];

  const minP = params.get('minPrice') || '';
  const maxP = params.get('maxPrice') || '';
  const activeRange = PRICE_RANGES.find((r) => r.min === minP && r.max === maxP);
  const activeTop =
    (categories.data || []).find((c) => c.slug === categorySlug || c.children?.some((ch) => ch.slug === categorySlug)) || null;
  const toggleCount = TOGGLES.filter(([k]) => params.get(k) === 'true').length;
  const applyPrice = () => {
    if (price.min !== minP || price.max !== maxP) update({ minPrice: price.min || null, maxPrice: price.max || null });
  };

  const filters = (
    <div className="filters">
      <div className="filters__head">
        <span>Filters{chips.length ? <em>{chips.length}</em> : null}</span>
        {chips.length ? (
          <button className="btn-link" onClick={clearAll}>
            Clear all
          </button>
        ) : null}
      </div>

      <div className="filters__search">
        <Icon name="search" size={16} />
        <label htmlFor="shop-search" className="sr-only">Search products</label>
        <input id="shop-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" />
        {search ? (
          <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
            <Icon name="close" size={14} />
          </button>
        ) : null}
      </div>

      <FilterGroup title="Category" count={categorySlug ? 1 : 0}>
        <ul className="filters__cats">
          <li>
            <button className={!categorySlug ? 'is-active' : ''} onClick={() => update({ category: null, size: null, color: null })}>
              All products
            </button>
          </li>
          {(categories.data || []).map((c) => {
            const open = activeTop?.id === c.id;
            return (
              <li key={c.id}>
                <button
                  className={categorySlug === c.slug ? 'is-active' : ''}
                  aria-expanded={c.children?.length ? open : undefined}
                  onClick={() => update({ category: c.slug, size: null, color: null })}
                >
                  {c.name}
                  {c.children?.length ? <Icon name="chevronDown" size={14} className={open ? 'is-open' : ''} /> : null}
                </button>
                {open && c.children?.length ? (
                  <ul>
                    {c.children.map((ch) => (
                      <li key={ch.id}>
                        <button className={categorySlug === ch.slug ? 'is-active' : ''} onClick={() => update({ category: ch.slug, size: null, color: null })}>
                          {ch.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </FilterGroup>

      {facets.data?.sizes.length ? (
        <FilterGroup title="Size" count={sizes.length}>
          <div className="filters__sizes">
            {facets.data.sizes.map((s) => (
              <button key={s} className={`${sizes.includes(s) ? 'is-active' : ''} ${s === 'ONESIZE' ? 'is-wide' : ''}`} aria-pressed={sizes.includes(s)} onClick={() => toggleList('size', s)}>
                {s === 'ONESIZE' ? 'One size' : s}
              </button>
            ))}
          </div>
        </FilterGroup>
      ) : null}

      {facets.data?.colors.length ? (
        <FilterGroup title="Colour" count={colors.length}>
          <div className="filters__colors">
            {facets.data.colors.map((c) => (
              <button
                key={c.name}
                className={colors.includes(c.name) ? 'is-active' : ''}
                aria-pressed={colors.includes(c.name)}
                onClick={() => toggleList('color', c.name)}
              >
                <span style={{ background: c.hex || '#ccc' }}>{colors.includes(c.name) ? <Icon name="check" size={12} /> : null}</span>
                {c.name}
              </button>
            ))}
          </div>
        </FilterGroup>
      ) : null}

      <FilterGroup title="Price" count={minP || maxP ? 1 : 0} defaultOpen={false}>
        <div className="filters__ranges">
          {PRICE_RANGES.map((r) => (
            <button
              key={r.label}
              className={activeRange === r ? 'is-active' : ''}
              aria-pressed={activeRange === r}
              onClick={() => (activeRange === r ? update({ minPrice: null, maxPrice: null }) : update({ minPrice: r.min || null, maxPrice: r.max || null }))}
            >
              {r.label}
            </button>
          ))}
        </div>
        <form
          className="filters__price"
          onSubmit={(e) => {
            e.preventDefault();
            applyPrice();
          }}
        >
          <label>
            <span>$</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              aria-label="Minimum price"
              placeholder={facets.data ? String(facets.data.price.min) : 'Min'}
              value={price.min}
              onChange={(e) => setPrice({ ...price, min: e.target.value })}
              onBlur={applyPrice}
            />
          </label>
          <span className="filters__to">to</span>
          <label>
            <span>$</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              aria-label="Maximum price"
              placeholder={facets.data ? String(facets.data.price.max) : 'Max'}
              value={price.max}
              onChange={(e) => setPrice({ ...price, max: e.target.value })}
              onBlur={applyPrice}
            />
          </label>
          <button type="submit" className="sr-only">Apply price</button>
        </form>
      </FilterGroup>

      <FilterGroup title="Refine" count={toggleCount}>
        <div className="filters__toggles">
          {TOGGLES.map(([key, label]) => (
            <label key={key} className="switch">
              <span>{label}</span>
              <input
                type="checkbox"
                role="switch"
                checked={params.get(key) === 'true'}
                onChange={(e) => update({ [key]: e.target.checked ? 'true' : null })}
              />
              <i aria-hidden="true" />
            </label>
          ))}
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <div className="container shop">
      <header className="shop__header">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Shop', to: '/shop' },
            ...(parentCat ? [{ label: parentCat.name, to: `/shop?category=${parentCat.slug}` }] : []),
            ...(currentCat ? [{ label: currentCat.name }] : []),
          ]}
        />
        <h1 className="fade-up">{heading}</h1>
        {currentCat?.description ? <p className="muted">{currentCat.description}</p> : null}
      </header>

      <div className="shop__layout">
        <aside className="shop__sidebar" aria-label="Filters">
          {filters}
        </aside>

        <div>
          <div className="shop__toolbar">
            <button className="btn btn-outline btn-sm shop__filter-btn" onClick={() => setFiltersOpen(true)}>
              <Icon name="filter" size={16} /> Filters{chips.length ? ` (${chips.length})` : ''}
            </button>
            <p className="muted shop__count" aria-live="polite">
              {products.isLoading ? 'Loading…' : `${total} product${total === 1 ? '' : 's'}`}
            </p>
            <label className="shop__sort">
              <span className="sr-only">Sort by</span>
              <select value={params.get('sort') || 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })}>
                {SORTS.map(([v, l]) => (
                  <option key={v} value={v}>
                    Sort: {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {chips.length ? (
            <div className="shop__chips">
              {chips.map((c) => (
                <button key={c.label} className="chip" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
                  {c.label} <Icon name="close" size={12} />
                </button>
              ))}
              <button className="btn-link shop__clear" onClick={clearAll}>
                Clear all
              </button>
            </div>
          ) : null}

          <div className={`shop__results ${products.isFetching && !products.isLoading ? 'is-fetching' : ''}`}>
            {products.isLoading ? (
              <ProductGridSkeleton count={8} />
            ) : products.isError ? (
              <EmptyState icon="alert" title="We couldn’t load products" action={<button className="btn" onClick={() => products.refetch()}>Try again</button>}>
                Please check your connection and try again.
              </EmptyState>
            ) : !items.length ? (
              <EmptyState
                icon="search"
                title="No matches found"
                action={
                  chips.length ? (
                    <button className="btn" onClick={clearAll}>Clear filters</button>
                  ) : (
                    <Link className="btn" to="/shop">Browse all</Link>
                  )
                }
              >
                Try removing a filter or searching for something else.
              </EmptyState>
            ) : (
              <div className="grid-products">
                {items.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 4} />
                ))}
              </div>
            )}
          </div>

          {pages > 1 ? (
            <nav className="pager" aria-label="Pagination">
              <button className="icon-btn" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} aria-label="Previous page">
                <Icon name="chevronLeft" />
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
                .map((n, i, arr) => (
                  <span key={n} style={{ display: 'contents' }}>
                    {i > 0 && n - arr[i - 1] > 1 ? <span className="pager__gap">…</span> : null}
                    <button
                      className={`pager__num ${n === page ? 'is-active' : ''}`}
                      aria-current={n === page ? 'page' : undefined}
                      onClick={() => {
                        update({ page: String(n) });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      {n}
                    </button>
                  </span>
                ))}
              <button className="icon-btn" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} aria-label="Next page">
                <Icon name="chevronRight" />
              </button>
            </nav>
          ) : null}
        </div>
      </div>

      {/* Mobile filter drawer */}
      <div className={`filter-drawer__backdrop ${filtersOpen ? 'is-open' : ''}`} onClick={() => setFiltersOpen(false)} />
      <aside className={`filter-drawer ${filtersOpen ? 'is-open' : ''}`} aria-hidden={!filtersOpen} aria-label="Filters" role="dialog">
        <header>
          <h2>Filters</h2>
          <button className="icon-btn" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
            <Icon name="close" />
          </button>
        </header>
        <div className="filter-drawer__body">{filters}</div>
        <footer>
          <button className="btn btn-outline" onClick={clearAll}>Clear all</button>
          <button className="btn" onClick={() => setFiltersOpen(false)}>
            Show {total} result{total === 1 ? '' : 's'}
          </button>
        </footer>
      </aside>
    </div>
  );
}
