import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { ProductCard } from '../../components/ProductCard';
import { ProductGridSkeleton, Skeleton } from '../../components/ui/Skeleton';
import { NewsletterForm } from '../../components/NewsletterForm';
import { Icon } from '../../components/ui/Icon';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import './HomePage.css';

const FALLBACK_HERO = {
  title: 'New Season, Soft Light',
  subtitle: 'Editorial essentials for the modern wardrobe',
  imageUrl: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1800&q=80',
  ctaLabel: 'Shop the collection',
  ctaHref: '/shop',
};

function ProductRow({ title, subtitle, query, href }: { title: string; subtitle: string; query: string; href: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['home-row', query],
    queryFn: () => api<any>(`/products?${query}&limit=4`, { auth: false }),
  });
  const items = data?.items || [];
  if (!isLoading && !items.length) return null;
  return (
    <section className="section container">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <Link to={href} className="link-arrow">
          View all <Icon name="arrowRight" size={16} />
        </Link>
      </div>
      {isLoading ? (
        <ProductGridSkeleton />
      ) : (
        <div className="grid-products">
          {items.map((p: any) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}

export function HomePage() {
  useDocumentTitle();
  const banners = useQuery({
    queryKey: ['banners'],
    queryFn: () => api<any[]>('/cms/banners', { auth: false }),
  });
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<any[]>('/categories'),
  });

  const slides = banners.data?.length ? banners.data : banners.isLoading ? [] : [FALLBACK_HERO];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const t = window.setInterval(() => setActive((i) => (i + 1) % slides.length), 7000);
    return () => window.clearInterval(t);
  }, [slides.length, paused]);

  const editorial = banners.data?.[1];

  return (
    <div className="home">
      <section
        className="hero"
        aria-roledescription="carousel"
        aria-label="Featured collections"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {slides.length === 0 ? <Skeleton className="hero__skeleton" /> : null}
        {slides.map((s: any, i: number) => (
          <div
            key={s.id || i}
            className={`hero__slide ${i === active ? 'is-active' : ''}`}
            aria-hidden={i !== active}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
          >
            <img src={s.imageUrl} alt="" className="hero__img" fetchPriority={i === 0 ? 'high' : 'low'} />
            <div className="hero__shade" />
            <div className="container hero__content">
              <p className="badge">LUNAIRE · {new Date().getFullYear()}</p>
              <h1>{s.title}</h1>
              {s.subtitle ? <p>{s.subtitle}</p> : null}
              <div className="hero__cta">
                <Link className="btn btn-lg hero__primary" to={s.ctaHref || '/shop'} tabIndex={i === active ? 0 : -1}>
                  {s.ctaLabel || 'Shop now'}
                </Link>
                <Link className="btn btn-lg btn-outline hero__outline" to="/shop" tabIndex={i === active ? 0 : -1}>
                  Shop all
                </Link>
              </div>
            </div>
          </div>
        ))}
        {slides.length > 1 ? (
          <div className="container hero__dots">
            {slides.map((_: any, i: number) => (
              <button
                key={i}
                className={i === active ? 'is-active' : ''}
                onClick={() => setActive(i)}
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === active}
              />
            ))}
          </div>
        ) : null}
      </section>

      <section className="section container">
        <div className="section-head">
          <div>
            <h2>Shop by category</h2>
            <p>Find your silhouette across women, men, and accessories.</p>
          </div>
        </div>
        <div className="category-grid">
          {categories.isLoading
            ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} style={{ aspectRatio: '4 / 5' }} />)
            : (categories.data || []).map((cat) => (
                <Link key={cat.id} to={`/shop?category=${cat.slug}`} className="category-tile">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                  ) : null}
                  <span className="category-tile__label">
                    {cat.name}
                    <small>
                      Explore <Icon name="arrowRight" size={14} />
                    </small>
                  </span>
                </Link>
              ))}
        </div>
      </section>

      <ProductRow
        title="Featured"
        subtitle="Pieces selected for form, fabric, and quiet presence."
        query="featured=true"
        href="/shop?featured=true"
      />

      {editorial ? (
        <section className="editorial container">
          <div className="editorial__media">
            <img src={editorial.imageUrl} alt="" loading="lazy" />
          </div>
          <div className="editorial__copy">
            <p className="badge">The edit</p>
            <h2>{editorial.title}</h2>
            {editorial.subtitle ? <p className="muted">{editorial.subtitle}</p> : null}
            <Link className="btn" to={editorial.ctaHref || '/shop'}>
              {editorial.ctaLabel || 'Discover'}
            </Link>
          </div>
        </section>
      ) : null}

      <ProductRow
        title="Best sellers"
        subtitle="Most-loved pieces from the house."
        query="bestseller=true"
        href="/shop?bestseller=true"
      />

      <section className="promo container">
        <div>
          <p className="badge">Limited time</p>
          <h2>10% off with LUNAIRE10</h2>
          <p className="muted">On orders over $100. Apply the code at checkout.</p>
        </div>
        <Link className="btn btn-lg" to="/shop">
          Shop now
        </Link>
      </section>

      <ProductRow
        title="New arrivals"
        subtitle="Fresh cuts just in from the atelier."
        query="newArrival=true"
        href="/shop?newArrival=true"
      />

      <section className="newsletter-band">
        <div className="container newsletter-band__inner">
          <div>
            <p className="badge">The LUNAIRE letter</p>
            <h2>First access, private sales, quiet inspiration.</h2>
          </div>
          <NewsletterForm source="home" dark />
        </div>
      </section>
    </div>
  );
}
