import { Link } from 'react-router-dom';
import { money } from '../lib/api';
import { useWishlist } from '../hooks/useWishlist';
import { Icon } from './ui/Icon';
import { Stars } from './ui/Stars';
import './ProductCard.css';

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  basePrice: number | string;
  compareAt?: number | string | null;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  ratingAvg?: number | string;
  ratingCount?: number;
  images?: { url: string; alt?: string | null }[];
  variants?: { color: string; colorHex?: string | null; stock: number }[];
  category?: { name: string } | null;
};

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const wishlist = useWishlist();
  const [image, hover] = product.images || [];
  const price = Number(product.basePrice);
  const compare = product.compareAt ? Number(product.compareAt) : 0;
  const discount = compare > price ? Math.round((1 - price / compare) * 100) : 0;
  const soldOut = product.variants ? product.variants.every((v) => v.stock <= 0) : false;
  const rating = Number(product.ratingAvg || 0);
  const saved = wishlist.has(product.id);

  const swatches = product.variants
    ? [...new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()].slice(0, 5)
    : [];

  return (
    <article className={`product-card ${soldOut ? 'is-sold-out' : ''}`}>
      <Link to={`/product/${product.slug}`} className="product-card__media" aria-label={product.name}>
        {image ? (
          <img
            src={image.url}
            alt={image.alt || product.name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className="product-card__img"
            onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
          />
        ) : null}
        {hover ? (
          <img
            src={hover.url}
            alt=""
            loading="lazy"
            decoding="async"
            className="product-card__img product-card__img--hover"
            onError={(e) => e.currentTarget.remove()}
          />
        ) : null}
        <span className="product-card__tags">
          {soldOut ? <span className="product-card__tag product-card__tag--dark">Sold out</span> : null}
          {!soldOut && discount ? <span className="product-card__tag product-card__tag--sale">−{discount}%</span> : null}
          {!soldOut && product.isNewArrival ? <span className="product-card__tag">New</span> : null}
          {!soldOut && !product.isNewArrival && product.isBestseller ? (
            <span className="product-card__tag">Bestseller</span>
          ) : null}
        </span>
        <span className="product-card__quick">View product</span>
      </Link>
      <button
        type="button"
        className={`product-card__wish ${saved ? 'is-saved' : ''}`}
        onClick={() => wishlist.toggle(product.id)}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      >
        <Icon name="heart" size={18} filled={saved} />
      </button>
      <div className="product-card__meta">
        <div className="product-card__row">
          <h3>
            <Link to={`/product/${product.slug}`}>{product.name}</Link>
          </h3>
        </div>
        <p className="product-card__price">
          <span className={discount ? 'is-sale' : ''}>{money(price)}</span>
          {discount ? <span className="product-card__compare">{money(compare)}</span> : null}
        </p>
        <div className="product-card__row product-card__sub">
          {swatches.length > 1 ? (
            <span className="product-card__swatches" aria-label={`${swatches.length} colours`}>
              {swatches.map(([name, hex]) => (
                <span key={name} title={name} style={{ background: hex || '#ccc' }} />
              ))}
            </span>
          ) : (
            <span />
          )}
          {product.ratingCount ? (
            <span className="product-card__rating">
              <Stars value={rating} size={11} />
              <span>({product.ratingCount})</span>
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
