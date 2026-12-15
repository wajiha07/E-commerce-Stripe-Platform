import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { money } from '../lib/api';
import { useCartUi } from '../store/cart';
import { useCart } from '../hooks/useCart';
import { useSettings } from '../hooks/useSettings';
import { Icon } from './ui/Icon';
import { QuantityStepper } from './ui/QuantityStepper';
import './CartDrawer.css';

export function FreeShippingBar({ subtotal, threshold }: { subtotal: number; threshold: number }) {
  if (!threshold) return null;
  const remaining = Math.max(0, threshold - subtotal);
  const pct = Math.min(100, (subtotal / threshold) * 100);
  return (
    <div className="ship-bar">
      <p>
        {remaining > 0 ? (
          <>
            You’re <strong>{money(remaining)}</strong> away from free shipping
          </>
        ) : (
          <>
            <Icon name="check" size={14} /> You’ve unlocked <strong>free shipping</strong>
          </>
        )}
      </p>
      <div className="ship-bar__track" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { open, setOpen } = useCartUi();
  const { data, update, remove } = useCart();
  const { freeShippingThreshold } = useSettings();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, setOpen]);

  const items = data?.items || [];

  return (
    <>
      <div className={`cart-drawer__backdrop ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} />
      <aside
        className={`cart-drawer ${open ? 'is-open' : ''}`}
        aria-hidden={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
      >
        <header>
          <h2>
            Your bag <span className="muted">({data?.itemCount || 0})</span>
          </h2>
          <button ref={closeRef} className="icon-btn" onClick={() => setOpen(false)} aria-label="Close bag" tabIndex={open ? 0 : -1}>
            <Icon name="close" />
          </button>
        </header>

        {items.length ? <FreeShippingBar subtotal={data?.subtotal || 0} threshold={freeShippingThreshold} /> : null}

        <div className="cart-drawer__items">
          {!items.length ? (
            <div className="cart-drawer__empty">
              <span className="empty-state__icon">
                <Icon name="bag" size={28} />
              </span>
              <p>Your bag is empty.</p>
              <Link className="btn" to="/shop" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
                Start shopping
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="cart-drawer__item">
                <Link to={`/product/${item.product.slug}`} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
                  {item.product.imageUrl ? <img src={item.product.imageUrl} alt={item.product.name} /> : <div className="cart-drawer__ph" />}
                </Link>
                <div className="cart-drawer__info">
                  <div className="cart-drawer__row">
                    <Link to={`/product/${item.product.slug}`} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
                      <strong>{item.product.name}</strong>
                    </Link>
                    <span>{money(item.lineTotal)}</span>
                  </div>
                  <p className="muted">
                    {item.color} · {item.size}
                  </p>
                  <div className="cart-drawer__row">
                    <QuantityStepper
                      size="sm"
                      value={item.quantity}
                      max={item.stock}
                      disabled={update.isPending}
                      onChange={(quantity) => update.mutate({ id: item.id, quantity })}
                    />
                    <button className="btn-link cart-drawer__remove" onClick={() => remove.mutate(item.id)} tabIndex={open ? 0 : -1}>
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length ? (
          <footer>
            <div className="cart-drawer__total">
              <span>Subtotal</span>
              <strong>{money(data?.subtotal || 0)}</strong>
            </div>
            <p className="muted cart-drawer__note">Shipping & taxes calculated at checkout.</p>
            <Link className="btn btn-lg" to="/checkout" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
              <Icon name="lock" size={16} /> Checkout
            </Link>
            <Link className="btn btn-outline" to="/cart" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
              View bag
            </Link>
          </footer>
        ) : null}
      </aside>
    </>
  );
}
