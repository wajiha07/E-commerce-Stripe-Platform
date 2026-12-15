import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useCartUi } from '../store/cart';
import { useCart } from '../hooks/useCart';
import { useWishlist } from '../hooks/useWishlist';
import { useSettings } from '../hooks/useSettings';
import { api, money } from '../lib/api';
import { CartDrawer } from '../components/CartDrawer';
import { SearchOverlay } from '../components/SearchOverlay';
import { NewsletterForm } from '../components/NewsletterForm';
import { Icon } from '../components/ui/Icon';
import './StoreLayout.css';

type Category = { id: string; name: string; slug: string; children?: Category[] };

function AccountMenu() {
  const { user, logout, isStaff, isSeller } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) {
    return (
      <Link to="/login" className="icon-btn" aria-label="Sign in" title="Sign in">
        <Icon name="user" />
      </Link>
    );
  }

  return (
    <div className="account-menu" ref={ref}>
      <button
        className="icon-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="account-menu__avatar">{user.firstName.charAt(0)}</span>
      </button>
      {open ? (
        <div className="account-menu__panel" role="menu">
          <div className="account-menu__head">
            <strong>
              {user.firstName} {user.lastName}
            </strong>
            <span className="muted">{user.email}</span>
          </div>
          <Link role="menuitem" to="/account">
            <Icon name="user" size={16} /> My account
          </Link>
          <Link role="menuitem" to="/orders">
            <Icon name="package" size={16} /> Orders
          </Link>
          <Link role="menuitem" to="/wishlist">
            <Icon name="heart" size={16} /> Wishlist
          </Link>
          <Link role="menuitem" to="/account/addresses">
            <Icon name="mapPin" size={16} /> Addresses
          </Link>
          {isSeller ? (
            <Link role="menuitem" to="/seller">
              <Icon name="sparkle" size={16} /> Seller portal
            </Link>
          ) : null}
          {isStaff ? (
            <Link role="menuitem" to="/admin">
              <Icon name="lock" size={16} /> Admin
            </Link>
          ) : null}
          <button
            role="menuitem"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
          >
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function StoreLayout() {
  const { user, isSeller } = useAuth();
  const { itemCount, setOpen } = useCartUi();
  const wishlist = useWishlist();
  const { freeShippingThreshold, store } = useSettings();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  useCart(); // keeps header bag count in sync

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories'),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if (e.key === '/' && !typing) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const topCategories = categories.data || [];

  return (
    <div className="store">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="announce">
        <div className="container announce__inner">
          <span>
            Complimentary shipping on orders over {money(freeShippingThreshold)}
            <span className="announce__extra"> · Free 30-day returns</span>
          </span>
        </div>
      </div>

      <header className={`store-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container store-header__inner">
          <div className="store-header__left">
            <button
              className="icon-btn store-header__burger"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Icon name="menu" />
            </button>
            <nav className="store-header__nav" aria-label="Primary">
              <NavLink to="/shop" end>
                Shop all
              </NavLink>
              {topCategories.slice(0, 3).map((c) => (
                <div className="nav-item" key={c.id}>
                  <Link to={`/shop?category=${c.slug}`}>{c.name}</Link>
                  {c.children?.length ? (
                    <div className="nav-item__mega">
                      <Link to={`/shop?category=${c.slug}`} className="nav-item__all">
                        All {c.name}
                      </Link>
                      {c.children.map((sub) => (
                        <Link key={sub.id} to={`/shop?category=${sub.slug}`}>
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              <Link to="/shop?newArrival=true">New in</Link>
              <Link to="/shop?onSale=true" className="nav-sale">
                Sale
              </Link>
            </nav>
          </div>

          <Link to="/" className="store-header__brand" aria-label="LUNAIRE home">
            LUNAIRE
          </Link>

          <div className="store-header__actions">
            <button
              className="icon-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="Search (press /)"
              title="Search ( / )"
            >
              <Icon name="search" />
            </button>
            <Link to="/wishlist" className="icon-btn store-header__hide-sm" aria-label={`Wishlist, ${wishlist.count} items`}>
              <Icon name="heart" />
              {wishlist.count ? <span className="icon-btn__count">{wishlist.count}</span> : null}
            </Link>
            <span className="store-header__hide-sm">
              <AccountMenu />
            </span>
            <button className="icon-btn" onClick={() => setOpen(true)} aria-label={`Open bag, ${itemCount} items`}>
              <Icon name="bag" />
              {itemCount ? <span className="icon-btn__count">{itemCount}</span> : null}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div className={`mobile-menu__backdrop ${menuOpen ? 'is-open' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`mobile-menu ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen} aria-label="Menu">
        <div className="mobile-menu__head">
          <span className="store-header__brand">LUNAIRE</span>
          <button className="icon-btn" onClick={() => setMenuOpen(false)} aria-label="Close menu" tabIndex={menuOpen ? 0 : -1}>
            <Icon name="close" />
          </button>
        </div>
        <nav className="mobile-menu__nav">
          <Link to="/shop" tabIndex={menuOpen ? 0 : -1}>Shop all</Link>
          <Link to="/shop?newArrival=true" tabIndex={menuOpen ? 0 : -1}>New in</Link>
          {topCategories.map((c) => (
            <details key={c.id}>
              <summary tabIndex={menuOpen ? 0 : -1}>
                {c.name} <Icon name="chevronDown" size={16} />
              </summary>
              <div>
                <Link to={`/shop?category=${c.slug}`} tabIndex={menuOpen ? 0 : -1}>All {c.name}</Link>
                {(c.children || []).map((sub) => (
                  <Link key={sub.id} to={`/shop?category=${sub.slug}`} tabIndex={menuOpen ? 0 : -1}>
                    {sub.name}
                  </Link>
                ))}
              </div>
            </details>
          ))}
          <Link to="/shop?onSale=true" className="nav-sale" tabIndex={menuOpen ? 0 : -1}>Sale</Link>
        </nav>
        <div className="mobile-menu__secondary">
          {user ? (
            <>
              <Link to="/account" tabIndex={menuOpen ? 0 : -1}><Icon name="user" size={18} /> My account</Link>
              <Link to="/orders" tabIndex={menuOpen ? 0 : -1}><Icon name="package" size={18} /> Orders</Link>
            </>
          ) : (
            <Link to="/login" tabIndex={menuOpen ? 0 : -1}><Icon name="user" size={18} /> Sign in / Register</Link>
          )}
          <Link to="/wishlist" tabIndex={menuOpen ? 0 : -1}><Icon name="heart" size={18} /> Wishlist {wishlist.count ? `(${wishlist.count})` : ''}</Link>
          <Link to="/track" tabIndex={menuOpen ? 0 : -1}><Icon name="truck" size={18} /> Track order</Link>
          <Link to={isSeller ? '/seller' : '/sell'} tabIndex={menuOpen ? 0 : -1}><Icon name="sparkle" size={18} /> {isSeller ? 'Seller portal' : 'Sell on LUNAIRE'}</Link>
          <Link to="/help" tabIndex={menuOpen ? 0 : -1}><Icon name="alert" size={18} /> Help & FAQ</Link>
        </div>
      </aside>

      <SearchOverlay open={searchOpen} onClose={closeSearch} />

      <main id="main">
        <Outlet />
      </main>

      <footer className="store-footer">
        <div className="store-footer__perks">
          <div className="container store-footer__perks-inner">
            <div>
              <Icon name="truck" size={22} />
              <div>
                <strong>Free shipping</strong>
                <span>On orders over {money(freeShippingThreshold)}</span>
              </div>
            </div>
            <div>
              <Icon name="refresh" size={22} />
              <div>
                <strong>30-day returns</strong>
                <span>Easy, no-fuss exchanges</span>
              </div>
            </div>
            <div>
              <Icon name="lock" size={22} />
              <div>
                <strong>Secure checkout</strong>
                <span>Payments processed by Stripe</span>
              </div>
            </div>
            <div>
              <Icon name="sparkle" size={22} />
              <div>
                <strong>Considered quality</strong>
                <span>Natural fibres, ethical ateliers</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container store-footer__inner">
          <div className="store-footer__about">
            <strong className="store-footer__brand">LUNAIRE</strong>
            <p className="muted">{store?.tagline || 'Contemporary fashion, quietly composed.'}</p>
            <p className="store-footer__label">Join the list</p>
            <p className="muted" style={{ marginTop: 0 }}>
              New collections, private sales and stories from the atelier.
            </p>
            <NewsletterForm source="footer" />
          </div>
          <div>
            <p className="store-footer__label">Shop</p>
            <ul>
              <li><Link to="/shop?newArrival=true">New arrivals</Link></li>
              <li><Link to="/shop?bestseller=true">Best sellers</Link></li>
              {topCategories.slice(0, 3).map((c) => (
                <li key={c.id}><Link to={`/shop?category=${c.slug}`}>{c.name}</Link></li>
              ))}
              <li><Link to="/shop?onSale=true">Sale</Link></li>
            </ul>
          </div>
          <div>
            <p className="store-footer__label">Help</p>
            <ul>
              <li><Link to="/help">FAQ</Link></li>
              <li><Link to="/help#shipping">Shipping</Link></li>
              <li><Link to="/help#returns">Returns & exchanges</Link></li>
              <li><Link to="/track">Track your order</Link></li>
              <li><Link to="/help#sizing">Size guide</Link></li>
            </ul>
          </div>
          <div>
            <p className="store-footer__label">Company</p>
            <ul>
              <li><Link to="/about">About LUNAIRE</Link></li>
              <li><Link to="/sell">Sell with us</Link></li>
              {store?.email ? <li><a href={`mailto:${store.email}`}>{store.email}</a></li> : null}
              {store?.phone ? <li><a href={`tel:${store.phone.replace(/\s/g, '')}`}>{store.phone}</a></li> : null}
            </ul>
          </div>
        </div>
        <div className="container store-footer__bottom">
          <span>© {new Date().getFullYear()} LUNAIRE. All rights reserved.</span>
          <span>We never store card details · Imagery via Unsplash</span>
        </div>
      </footer>
      <CartDrawer />
    </div>
  );
}
