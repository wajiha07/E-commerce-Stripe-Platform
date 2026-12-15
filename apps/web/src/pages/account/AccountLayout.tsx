import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../../components/ui/Icon';
import './Account.css';

const TABS = [
  ['/account', 'Profile', 'user'],
  ['/orders', 'Orders', 'package'],
  ['/account/addresses', 'Addresses', 'mapPin'],
  ['/wishlist', 'Wishlist', 'heart'],
  ['/account/security', 'Security', 'lock'],
] as const;

export function AccountLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="container page account">
      <header className="account__head">
        <div>
          <p className="badge">My account</p>
          <h1 className="page-title">Hello, {user?.firstName}</h1>
        </div>
        <button
          className="btn btn-outline btn-sm"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
        >
          <Icon name="logout" size={16} /> Sign out
        </button>
      </header>
      <div className="account__layout">
        <nav className="account__nav" aria-label="Account">
          {TABS.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end>
              <Icon name={icon} size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <section className="account__body">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
