import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { money } from '../utils.js';

export default function Wishlist() {
  const { wishlist } = useAuth(); // thay đổi khi bấm tim -> tải lại danh sách
  const [items, setItems] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [toast, show] = useToast();

  useEffect(() => { api('/auth/wishlist').then(setItems).catch(() => setItems([])); }, [wishlist]);
  useEffect(() => { api('/coupons/available').then(setCoupons).catch(() => {}); }, []);

  return (
    <div className="container page">
      <h1>Sản phẩm yêu thích</h1>
      {items === null ? <p>Đang tải...</p> : items.length === 0 ? <p>Bạn chưa thêm sản phẩm nào vào yêu thích.</p> : (
        <div className="grid">{items.map((p) => <ProductCard key={p._id} p={p} onToast={show} />)}</div>
      )}

      <h2 style={{ marginTop: 36 }}>Mã giảm giá dành cho bạn</h2>
      {coupons.length === 0 ? <p className="muted">Hiện chưa có mã nào.</p> : (
        <div className="grid">
          {coupons.map((c) => (
            <div className="coupon-chip" key={c._id}>
              <b>{c.code}</b> — {c.type === 'percent' ? `giảm ${c.value}%` : `giảm ${money(c.value)}`}
              {c.minOrder > 0 && <> (đơn từ {money(c.minOrder)})</>}
              <div className="muted">HSD: {new Date(c.endDate).toLocaleDateString('vi-VN')}</div>
            </div>
          ))}
        </div>
      )}
      <p className="muted" style={{ marginTop: 12 }}>
        Nhận thông báo khuyến mãi: hiện hiển thị mã mới ngay trên trang chủ. Có thể mở rộng bằng email/push sau.
      </p>
      {toast}
    </div>
  );
}
