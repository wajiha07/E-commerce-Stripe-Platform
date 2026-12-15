import { Link } from 'react-router-dom';
import { money } from '../../lib/api';
import { useCart } from '../../hooks/useCart';
import { useSettings } from '../../hooks/useSettings';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { FreeShippingBar } from '../../components/CartDrawer';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Skeleton';
import { Icon } from '../../components/ui/Icon';
import './CartPage.css';

export function CartPage() {
  useDocumentTitle('Your bag');
  const { data, isLoading, update, remove } = useCart();
  const { freeShippingThreshold } = useSettings();

  if (isLoading) return <PageLoader />;

  const items = data?.items || [];
  if (!items.length) {
    return (
      <div className="container">
        <EmptyState icon="bag" title="Your bag is empty" action={<Link className="btn" to="/shop">Start shopping</Link>}>
          Discover new arrivals and pieces you’ll love for years.
        </EmptyState>
      </div>
    );
  }

  const freeShip = (data?.subtotal || 0) >= freeShippingThreshold;

  return (
    <div className="container page cart-page">
      <h1 className="page-title">Your bag</h1>
      <p className="muted">
        {data!.itemCount} item{data!.itemCount === 1 ? '' : 's'}
      </p>

      {data?.multiSeller ? (
        <div className="notice notice--warn" role="alert">
          <Icon name="alert" size={18} />
          <span>Your bag has items from more than one seller. Checkout currently supports one seller per order — please remove items from other sellers to continue.</span>
        </div>
      ) : null}

      <div className="cart-page__layout">
        <ul className="cart-page__items">
          {items.map((item) => (
            <li key={item.id} className="cart-line">
              <Link to={`/product/${item.product.slug}`} className="cart-line__img">
                {item.product.imageUrl ? <img src={item.product.imageUrl} alt={item.product.name} /> : null}
              </Link>
              <div className="cart-line__info">
                <div className="cart-line__top">
                  <div>
                    <Link to={`/product/${item.product.slug}`} className="cart-line__name">
                      {item.product.name}
                    </Link>
                    <p className="muted">
                      {item.color} · {item.size}
                    </p>
                    <p className="muted">{money(item.price)} each</p>
                  </div>
                  <strong>{money(item.lineTotal)}</strong>
                </div>
                <div className="cart-line__bottom">
                  <QuantityStepper
                    value={item.quantity}
                    max={item.stock}
                    disabled={update.isPending}
                    onChange={(quantity) => update.mutate({ id: item.id, quantity })}
                  />
                  {item.stock <= 3 ? <span className="cart-line__low">Only {item.stock} left</span> : null}
                  <button className="btn-link cart-line__remove" onClick={() => remove.mutate(item.id)}>
                    <Icon name="trash" size={15} /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="cart-summary panel">
          <h2>Order summary</h2>
          <FreeShippingBar subtotal={data!.subtotal} threshold={freeShippingThreshold} />
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{money(data!.subtotal)}</dd>
            </div>
            <div>
              <dt>Shipping</dt>
              <dd>{freeShip ? 'Free' : 'Calculated at checkout'}</dd>
            </div>
            <div>
              <dt>Tax</dt>
              <dd>Calculated at checkout</dd>
            </div>
          </dl>
          <div className="cart-summary__total">
            <span>Estimated total</span>
            <strong>{money(data!.subtotal)}</strong>
          </div>
          {data?.multiSeller ? (
            <button className="btn btn-lg btn-block" disabled>
              Checkout
            </button>
          ) : (
            <Link className="btn btn-lg btn-block" to="/checkout">
              <Icon name="lock" size={16} /> Secure checkout
            </Link>
          )}
          <Link to="/shop" className="cart-summary__continue">
            Continue shopping
          </Link>
          <p className="muted cart-summary__note">Have a promo code? Apply it at checkout.</p>
        </aside>
      </div>
    </div>
  );
}
