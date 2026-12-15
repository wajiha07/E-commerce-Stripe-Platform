import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { StoreLayout } from './layouts/StoreLayout';
import { HomePage } from './pages/store/HomePage';
import { ShopPage } from './pages/store/ShopPage';
import { ProductPage } from './pages/store/ProductPage';
import { CartPage } from './pages/store/CartPage';
import { CheckoutPage } from './pages/store/CheckoutPage';
import { OrderConfirmationPage } from './pages/store/OrderConfirmationPage';
import { OrdersPage } from './pages/store/OrdersPage';
import { OrderDetailPage } from './pages/store/OrderDetailPage';
import { TrackOrderPage } from './pages/store/TrackOrderPage';
import { LoginPage } from './pages/store/LoginPage';
import { RegisterPage } from './pages/store/RegisterPage';
import { WishlistPage } from './pages/store/WishlistPage';
import { HelpPage } from './pages/store/HelpPage';
import { AboutPage } from './pages/store/AboutPage';
import { NotFoundPage } from './pages/store/NotFoundPage';
import { AccountLayout } from './pages/account/AccountLayout';
import { ProfilePage } from './pages/account/ProfilePage';
import { AddressesPage } from './pages/account/AddressesPage';
import { SecurityPage } from './pages/account/SecurityPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PageLoader } from './components/ui/Skeleton';

/** Lazy-load a named export so admin/seller code stays out of the storefront bundle. */
function lazyNamed<T extends Record<string, ComponentType<any>>>(loader: () => Promise<T>, name: keyof T) {
  return lazy(() => loader().then((m) => ({ default: m[name] })));
}

const BecomeSellerPage = lazyNamed(() => import('./pages/seller/BecomeSellerPage'), 'BecomeSellerPage');
const SellerLayout = lazyNamed(() => import('./layouts/SellerLayout'), 'SellerLayout');
const SellerOverview = lazyNamed(() => import('./pages/seller/SellerOverview'), 'SellerOverview');
const SellerOnboarding = lazyNamed(() => import('./pages/seller/SellerOnboarding'), 'SellerOnboarding');
const SellerProducts = lazyNamed(() => import('./pages/seller/SellerProducts'), 'SellerProducts');
const SellerOrders = lazyNamed(() => import('./pages/seller/SellerOrders'), 'SellerOrders');

const AdminLayout = lazyNamed(() => import('./layouts/AdminLayout'), 'AdminLayout');
const AdminDashboard = lazyNamed(() => import('./pages/admin/AdminDashboard'), 'AdminDashboard');
const AdminProducts = lazyNamed(() => import('./pages/admin/AdminProducts'), 'AdminProducts');
const AdminProductForm = lazyNamed(() => import('./pages/admin/AdminProductForm'), 'AdminProductForm');
const AdminCategories = lazyNamed(() => import('./pages/admin/AdminCategories'), 'AdminCategories');
const AdminOrders = lazyNamed(() => import('./pages/admin/AdminOrders'), 'AdminOrders');
const AdminOrderDetail = lazyNamed(() => import('./pages/admin/AdminOrderDetail'), 'AdminOrderDetail');
const AdminCustomers = lazyNamed(() => import('./pages/admin/AdminCustomers'), 'AdminCustomers');
const AdminReviews = lazyNamed(() => import('./pages/admin/AdminReviews'), 'AdminReviews');
const AdminPayments = lazyNamed(() => import('./pages/admin/AdminPayments'), 'AdminPayments');
const AdminCoupons = lazyNamed(() => import('./pages/admin/AdminCoupons'), 'AdminCoupons');
const AdminShipping = lazyNamed(() => import('./pages/admin/AdminShipping'), 'AdminShipping');
const AdminCms = lazyNamed(() => import('./pages/admin/AdminCms'), 'AdminCms');
const AdminNewsletter = lazyNamed(() => import('./pages/admin/AdminNewsletter'), 'AdminNewsletter');
const AdminReports = lazyNamed(() => import('./pages/admin/AdminReports'), 'AdminReports');
const AdminSettings = lazyNamed(() => import('./pages/admin/AdminSettings'), 'AdminSettings');
const AdminStaff = lazyNamed(() => import('./pages/admin/AdminStaff'), 'AdminStaff');
const AdminSellers = lazyNamed(() => import('./pages/admin/AdminSellers'), 'AdminSellers');

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<HomePage />} />
          <Route path="shop" element={<ShopPage />} />
          <Route path="product/:slug" element={<ProductPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="order/confirmation/:id" element={<OrderConfirmationPage />} />
          <Route path="track" element={<TrackOrderPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="sell" element={<BecomeSellerPage />} />
          <Route path="profile" element={<Navigate to="/account" replace />} />

          <Route
            element={
              <ProtectedRoute>
                <AccountLayout />
              </ProtectedRoute>
            }
          >
            <Route path="account" element={<ProfilePage />} />
            <Route path="account/addresses" element={<AddressesPage />} />
            <Route path="account/security" element={<SecurityPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:id" element={<OrderDetailPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route
          path="seller"
          element={
            <ProtectedRoute seller>
              <SellerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<SellerOverview />} />
          <Route path="onboarding" element={<SellerOnboarding />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="orders" element={<SellerOrders />} />
        </Route>

        <Route
          path="admin"
          element={
            <ProtectedRoute staff>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductForm />} />
          <Route path="products/:id" element={<AdminProductForm />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:id" element={<AdminOrderDetail />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="sellers" element={<AdminSellers />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="coupons" element={<AdminCoupons />} />
          <Route path="shipping" element={<AdminShipping />} />
          <Route path="cms" element={<AdminCms />} />
          <Route path="newsletter" element={<AdminNewsletter />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="staff" element={<AdminStaff />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
