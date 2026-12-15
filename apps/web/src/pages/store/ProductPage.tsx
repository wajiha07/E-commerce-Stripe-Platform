import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, money } from '../../lib/api';
import { sizeLabel, sortSizes } from '../../lib/sizes';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { useSettings } from '../../hooks/useSettings';
import { useRecentlyViewed } from '../../hooks/useRecentlyViewed';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useCartUi } from '../../store/cart';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { Icon } from '../../components/ui/Icon';
import { Stars } from '../../components/ui/Stars';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { Skeleton, ProductGridSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProductCard } from '../../components/ProductCard';
import { Reviews } from '../../components/Reviews';
import './ProductPage.css';

type Variant = { id: string; size: string; color: string; colorHex?: string | null; price?: string | null; stock: number };

function addBusinessDays(date: Date, days: number) {
  const d = new Date(date);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added++;
  }
  return d;
}

function ProductJsonLd({ product, price }: { product: any; price: number }) {
  const inStock = product.variants.some((v: Variant) => v.stock > 0);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images.map((i: any) => i.url),
    sku: product.variants[0]?.sku,
    brand: { '@type': 'Brand', name: product.seller?.storeName || 'LUNAIRE' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: price.toFixed(2),
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: window.location.href,
    },
    ...(product.ratingCount
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(product.ratingAvg).toFixed(1),
            reviewCount: product.ratingCount,
          },
        }
      : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

function Gallery({ images, name }: { images: { id: string; url: string; alt?: string | null }[]; name: string }) {
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const count = images.length;
  const go = (d: number) => setIdx((i) => (i + d + count) % count);

  useEffect(() => setIdx(0), [images]);

  if (!count) return <div className="pdp__main-image" />;
  const current = images[idx];

  return (
    <div className={`pdp__gallery ${count > 1 ? '' : 'pdp__gallery--single'}`}>
      {count > 1 ? (
        <div className="pdp__thumbs" role="tablist" aria-label="Product images">
          {images.map((img, i) => (
            <button
              key={img.id}
              role="tab"
              aria-selected={i === idx}
              aria-label={`Image ${i + 1}`}
              onClick={() => setIdx(i)}
              className={i === idx ? 'active' : ''}
            >
              <img src={img.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
      <div
        className={`pdp__main-image ${zoom ? 'is-zoomed' : ''}`}
        onMouseMove={(e) => {
          if (window.matchMedia('(hover: none)').matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1);
          if (e.key === 'ArrowLeft') go(-1);
        }}
        tabIndex={0}
        aria-label={`${name}, image ${idx + 1} of ${count}. Use arrow keys to browse.`}
      >
        <img
          key={current.url}
          src={current.url}
          alt={current.alt || name}
          style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
        {count > 1 ? (
          <>
            <button className="pdp__nav pdp__nav--prev" onClick={() => go(-1)} aria-label="Previous image">
              <Icon name="chevronLeft" />
            </button>
            <button className="pdp__nav pdp__nav--next" onClick={() => go(1)} aria-label="Next image">
              <Icon name="chevronRight" />
            </button>
            <span className="pdp__counter">
              {idx + 1} / {count}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}

export function ProductPage() {
  const { slug = '' } = useParams();
  const { setOpen } = useCartUi();
  const { add } = useCart();
  const wishlist = useWishlist();
  const { freeShippingThreshold } = useSettings();
  const recent = useRecentlyViewed(slug);
  const buyRef = useRef<HTMLButtonElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => api<any>(`/products/${slug}`, { auth: false }),
  });
  const related = useQuery({
    queryKey: ['related', slug],
    queryFn: () => api<any[]>(`/products/${slug}/related?limit=4`, { auth: false }),
    enabled: !!product,
  });

  const variants: Variant[] = product?.variants || [];
  const colors = useMemo(() => {
    const map = new Map<string, { name: string; hex?: string | null; inStock: boolean }>();
    for (const v of variants) {
      const prev = map.get(v.color);
      map.set(v.color, { name: v.color, hex: prev?.hex || v.colorHex, inStock: (prev?.inStock ?? false) || v.stock > 0 });
    }
    return [...map.values()];
  }, [variants]);

  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);

  // Reset selection when navigating between products
  useEffect(() => {
    setColor('');
    setSize('');
    setQty(1);
    setSizeError(false);
  }, [slug]);

  const activeColor = color || colors.find((c) => c.inStock)?.name || colors[0]?.name || '';
  const sizeOptions = useMemo(
    () => sortSizes(variants.filter((v) => v.color === activeColor), (v) => v.size),
    [variants, activeColor],
  );
  const activeSize = size || (sizeOptions.length === 1 ? sizeOptions[0].size : '');
  const variant = sizeOptions.find((v) => v.size === activeSize);

  useEffect(() => {
    if (product) {
      recent.track(product);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [product?.id]);

  const price = Number(variant?.price ?? product?.basePrice ?? 0);
  const compare = product?.compareAt ? Number(product.compareAt) : 0;
  const discount = compare > price ? Math.round((1 - price / compare) * 100) : 0;
  useDocumentTitle(product?.name, product?.description, product?.images?.[0]?.url);

  if (isLoading) {
    return (
      <div className="container pdp">
        <Skeleton style={{ aspectRatio: '3 / 4' }} />
        <div style={{ display: 'grid', gap: '1rem', alignContent: 'start' }}>
          <Skeleton style={{ height: 14, width: '30%' }} />
          <Skeleton style={{ height: 44, width: '80%' }} />
          <Skeleton style={{ height: 20, width: '25%' }} />
          <Skeleton style={{ height: 90 }} />
          <Skeleton style={{ height: 52 }} />
        </div>
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="container">
        <EmptyState icon="search" title="Product not found" action={<Link className="btn" to="/shop">Continue shopping</Link>}>
          This piece may have sold out or been removed.
        </EmptyState>
      </div>
    );
  }

  const saved = wishlist.has(product.id);
  const lowStock = variant && variant.stock > 0 && variant.stock <= 5;
  const today = new Date();
  const eta = `${addBusinessDays(today, 3).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} – ${addBusinessDays(today, 7).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`;

  function addToBag() {
    if (!variant) {
      setSizeError(true);
      document.getElementById('size-group')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    add.mutate({ variantId: variant.id, quantity: qty }, { onSuccess: () => setOpen(true) });
  }

  const ctaLabel = add.isPending
    ? 'Adding…'
    : variant && variant.stock < 1
      ? 'Sold out'
      : `Add to bag · ${money(price * qty)}`;

  const parent = product.category?.parent;

  return (
    <>
      <ProductJsonLd product={product} price={price} />
      <div className="container pdp__crumbs">
        <Breadcrumbs
          items={[
            { label: 'Home', to: '/' },
            { label: 'Shop', to: '/shop' },
            ...(parent ? [{ label: parent.name, to: `/shop?category=${parent.slug}` }] : []),
            ...(product.category ? [{ label: product.category.name, to: `/shop?category=${product.category.slug}` }] : []),
            { label: product.name },
          ]}
        />
      </div>
      <div className="container pdp">
        <Gallery images={product.images} name={product.name} />

        <div className="pdp__info">
          <div className="pdp__eyebrow">
            <Link to={`/shop?category=${product.category?.slug}`} className="badge">
              {product.category?.name}
            </Link>
            {product.isNewArrival ? <span className="pdp__pill">New</span> : null}
            {discount ? <span className="pdp__pill pdp__pill--sale">−{discount}%</span> : null}
          </div>
          <h1>{product.name}</h1>
          {product.seller ? (
            <p className="muted pdp__seller">
              Sold by <strong>{product.seller.storeName}</strong>
            </p>
          ) : null}
          <div className="pdp__price-row">
            <p className="pdp__price">
              <span className={discount ? 'is-sale' : ''}>{money(price)}</span>
              {discount ? <s>{money(compare)}</s> : null}
            </p>
            {product.ratingCount ? (
              <a href="#reviews" className="pdp__rating">
                <Stars value={Number(product.ratingAvg)} />
                <span>
                  {Number(product.ratingAvg).toFixed(1)} · {product.ratingCount} review{product.ratingCount === 1 ? '' : 's'}
                </span>
              </a>
            ) : null}
          </div>
          <p className="pdp__desc">{product.description}</p>

          <div className="pdp__options">
            {colors.length ? (
              <div>
                <p className="pdp__label">
                  Colour: <strong>{activeColor}</strong>
                </p>
                <div className="swatches" role="radiogroup" aria-label="Colour">
                  {colors.map((c) => (
                    <button
                      key={c.name}
                      role="radio"
                      aria-checked={c.name === activeColor}
                      className={`${c.name === activeColor ? 'active' : ''} ${c.inStock ? '' : 'is-oos'}`}
                      style={{ background: c.hex || '#ddd' }}
                      onClick={() => {
                        setColor(c.name);
                        setSize('');
                      }}
                      title={c.inStock ? c.name : `${c.name} — sold out`}
                      aria-label={c.inStock ? c.name : `${c.name}, sold out`}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            <div id="size-group">
              <div className="pdp__label-row">
                <p className="pdp__label">
                  Size{activeSize ? <>: <strong>{sizeLabel(activeSize)}</strong></> : null}
                </p>
                <Link to="/help#sizing" className="pdp__guide">
                  Size guide
                </Link>
              </div>
              <div className={`sizes ${sizeError ? 'has-error' : ''}`} role="radiogroup" aria-label="Size">
                {sizeOptions.map((v) => (
                  <button
                    key={v.id}
                    role="radio"
                    aria-checked={v.size === activeSize}
                    className={`${v.size === activeSize ? 'active' : ''} ${v.stock < 1 ? 'is-oos' : ''}`}
                    disabled={v.stock < 1}
                    onClick={() => {
                      setSize(v.size);
                      setSizeError(false);
                      setQty(1);
                    }}
                    title={v.stock < 1 ? 'Sold out' : undefined}
                  >
                    {sizeLabel(v.size)}
                  </button>
                ))}
              </div>
              {sizeError ? <p className="error-text" role="alert">Please select a size.</p> : null}
              {lowStock ? <p className="pdp__low">Only {variant!.stock} left — order soon</p> : null}
            </div>
          </div>

          <div className="pdp__buy">
            <QuantityStepper value={qty} max={variant?.stock || 10} onChange={setQty} disabled={!!variant && variant.stock < 1} />
            <button
              ref={buyRef}
              className="btn btn-lg pdp__add"
              disabled={(!!variant && variant.stock < 1) || add.isPending}
              onClick={addToBag}
            >
              {ctaLabel}
            </button>
            <button
              className={`pdp__wish ${saved ? 'is-saved' : ''}`}
              onClick={() => wishlist.toggle(product.id)}
              aria-pressed={saved}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            >
              <Icon name="heart" filled={saved} />
            </button>
          </div>

          <ul className="pdp__perks">
            <li>
              <Icon name="truck" size={18} />
              <span>
                Estimated delivery <strong>{eta}</strong>
                <br />
                <span className="muted">Free shipping over {money(freeShippingThreshold)}</span>
              </span>
            </li>
            <li>
              <Icon name="refresh" size={18} />
              <span>Free returns within 30 days</span>
            </li>
            <li>
              <Icon name="lock" size={18} />
              <span>Secure checkout with Stripe</span>
            </li>
          </ul>

          <div className="accordion">
            <details open>
              <summary>
                Details <Icon name="chevronDown" size={18} />
              </summary>
              <div className="accordion__body">
                {product.story ? <p>{product.story}</p> : <p>{product.description}</p>}
                <p>
                  Available in {colors.length} colour{colors.length === 1 ? '' : 's'} · Sizes{' '}
                  {sortSizes([...new Set(variants.map((v) => v.size))], (s) => s).map(sizeLabel).join(', ')}
                </p>
              </div>
            </details>
            <details>
              <summary>
                Care <Icon name="chevronDown" size={18} />
              </summary>
              <div className="accordion__body">
                <p>Dry clean or gentle hand wash cold. Lay flat to dry. Cool iron on reverse. Store folded, away from direct sunlight.</p>
              </div>
            </details>
            <details>
              <summary>
                Shipping & returns <Icon name="chevronDown" size={18} />
              </summary>
              <div className="accordion__body">
                <p>Standard delivery in 5–7 business days, express in 2–3. Complimentary on orders over {money(freeShippingThreshold)}.</p>
                <p>
                  Return unworn items with tags within 30 days for a full refund. <Link to="/help#returns">Learn more</Link>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      <div className="container">
        <Reviews slug={slug} />

        {related.isLoading || related.data?.length ? (
          <section className="section">
            <div className="section-head">
              <div>
                <h2>You may also like</h2>
              </div>
            </div>
            {related.isLoading ? (
              <ProductGridSkeleton />
            ) : (
              <div className="grid-products">
                {related.data!.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>
        ) : null}

        {recent.items.length ? (
          <section className="section" style={{ paddingTop: 0 }}>
            <div className="section-head">
              <div>
                <h2>Recently viewed</h2>
              </div>
            </div>
            <div className="grid-products">
              {recent.items.slice(0, 4).map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className={`pdp__sticky ${showSticky ? 'is-visible' : ''}`} aria-hidden={!showSticky}>
        <div className="container pdp__sticky-inner">
          {product.images[0] ? <img src={product.images[0].url} alt="" /> : null}
          <div>
            <strong>{product.name}</strong>
            <span>
              {money(price)}
              {activeSize ? ` · ${activeColor} / ${sizeLabel(activeSize)}` : ''}
            </span>
          </div>
          <button className="btn" onClick={addToBag} disabled={(!!variant && variant.stock < 1) || add.isPending} tabIndex={showSticky ? 0 : -1}>
            {variant && variant.stock < 1 ? 'Sold out' : 'Add to bag'}
          </button>
        </div>
      </div>
    </>
  );
}
