import { NavLink, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const MENU = [
  { to: '/admin', label: '📊 Dashboard', perm: 'reports', end: true },
  { to: '/admin/products', label: '☕ Sản phẩm', perm: 'products' },
  { to: '/admin/orders', label: '🧾 Đơn hàng', perm: 'orders' },
  { to: '/admin/qr', label: '📱 QR đặt món tại bàn', perm: 'orders' },
  { to: '/admin/customers', label: '👥 Khách hàng', perm: 'customers' },
  { to: '/admin/coupons', label: '🏷️ Khuyến mãi', perm: 'coupons' },
  { to: '/admin/categories', label: '🗂️ Danh mục', perm: 'categories' },
  { to: '/admin/staff', label: '🔐 Nhân viên & quyền', adminOnly: true },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const can = (m) => (m.adminOnly ? user.role === 'admin' : user.role === 'admin' || user.permissions.includes(m.perm));
  const menu = MENU.filter(can);

  return (
    <div className="admin">
      <aside>
        <h3>Quản trị</h3>
        {menu.map((m) => (
          <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => (isActive ? 'active' : '')}>{m.label}</NavLink>
        ))}
        <div style={{ borderTop: '1px solid #4a3535', marginTop: 14, paddingTop: 10 }}>
          <Link to="/">← Về cửa hàng</Link>
          <a href="#logout" onClick={(e) => { e.preventDefault(); logout(); }}>Đăng xuất ({user.role === 'admin' ? 'Admin' : 'Nhân viên'})</a>
        </div>
      </aside>
      <main>
        {menu.length === 0 ? <p>Tài khoản của bạn chưa được cấp quyền nào. Liên hệ Admin.</p> : <Outlet />}
      </main>
    </div>
  );
}
