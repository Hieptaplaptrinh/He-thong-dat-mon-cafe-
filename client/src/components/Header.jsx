import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { BRAND } from '../utils.js';

export default function Header() {
  const { user, isStaff, logout } = useAuth();
  const { count } = useCart();
  const [q, setQ] = useState('');
  const nav = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    nav(`/products?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="logo">{BRAND}</Link>
          <form className="search" onSubmit={submit}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Xin chà" />
            <button type="submit">🔍</button>
          </form>
          <div className="top-actions">
            <div className="hotline">
              <small>Giao tận nơi</small>
              <b>19001755</b>
            </div>
            <div className="account-box">
              {user ? (
                <>
                  <div>
                    <div>Xin chào,</div>
                    <small>{user.name}</small>
                  </div>
                  <div className="menu">
                    <Link to="/profile">Tài khoản của tôi</Link>
                    <Link to="/orders">Đơn hàng của tôi</Link>
                    <Link to="/wishlist">Sản phẩm yêu thích</Link>
                    {isStaff && <Link to="/admin">Trang quản trị</Link>}
                    <button onClick={() => { logout(); nav('/'); }}>Đăng xuất</button>
                  </div>
                </>
              ) : (
                <Link to="/login">
                  <div>Tài khoản</div>
                  <small>Đăng nhập</small>
                </Link>
              )}
            </div>
            <Link to="/cart" className="cart-btn">
              🛒 Giỏ hàng <span className="badge">{count}</span>
            </Link>
          </div>
        </div>
      </div>
      <div className="navbar">
        <div className="container">
          <Link to="/products" className="cat-toggle">☰ Danh mục sản phẩm</Link>
          <Link to="/products?flag=new">Món mới</Link>
          <Link to="/products?flag=best">Bán chạy</Link>
          <Link to="/#khuyen-mai">Khuyến mãi</Link>
          {!user && <Link to="/track">Đơn của tôi</Link>}
          <Link to="/#gioi-thieu">Giới thiệu</Link>
        </div>
      </div>
    </>
  );
}
