import { Routes, Route, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getTable, setTable, clearTable } from './table.js';
import Header from './components/Header.jsx';
import { RequireAuth, RequireStaff } from './components/Guards.jsx';
import { BRAND } from './utils.js';

import Home from './pages/Home.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Orders from './pages/Orders.jsx';
import { TrackList, TrackDetail } from './pages/Track.jsx';
import AdminQR from './admin/AdminQR.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import { Login, Register, ForgotPassword, ResetPassword } from './pages/Auth.jsx';
import Profile from './pages/Profile.jsx';
import Wishlist from './pages/Wishlist.jsx';

import AdminLayout from './admin/AdminLayout.jsx';
import Dashboard from './admin/Dashboard.jsx';
import AdminProducts from './admin/AdminProducts.jsx';
import AdminOrders from './admin/AdminOrders.jsx';
import AdminCustomers from './admin/AdminCustomers.jsx';
import AdminCoupons from './admin/AdminCoupons.jsx';
import AdminCategories from './admin/AdminCategories.jsx';
import AdminStaff from './admin/AdminStaff.jsx';

function ShopLayout() {
  const { pathname } = useLocation();
  const [sp] = useSearchParams();
  const [table, setTableState] = useState(getTable());

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  // Khách quét QR: https://.../?table=5  -> ghi nhớ bàn
  useEffect(() => {
    const t = sp.get('table');
    if (t) { setTable(t); setTableState(getTable()); }
  }, [sp]);

  const leaveTable = () => { clearTable(); setTableState(''); };

  return (
    <>
      <Header />
      {table && (
        <div className="table-banner">
          🪑 Bạn đang gọi món tại <b>bàn {table}</b>. Không cần đăng nhập.
          <button onClick={leaveTable}>Không phải bàn này</button>
        </div>
      )}
      <Outlet context={{ table, leaveTable }} />
      <div className="footer">
        <div className="container">© {new Date().getFullYear()} {BRAND}. Hotline: 19001755 — Dự án học tập.</div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<ShopLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/track" element={<TrackList />} />
        <Route path="/track/:id" element={<TrackDetail />} />
        <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
        <Route path="/orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
        <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/wishlist" element={<RequireAuth><Wishlist /></RequireAuth>} />
        <Route path="*" element={<div className="container page"><h1>404 - Không tìm thấy trang</h1></div>} />
      </Route>

      <Route path="/admin" element={<RequireStaff><AdminLayout /></RequireStaff>}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="coupons" element={<AdminCoupons />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="staff" element={<AdminStaff />} />
        <Route path="qr" element={<AdminQR />} />
      </Route>
    </Routes>
  );
}
