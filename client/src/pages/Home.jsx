import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import { useToast } from '../components/Toast.jsx';
import { BRAND, money } from '../utils.js';

const BANNERS = [
  { title: 'Lên Luôn!', sub: 'Fuel your joy!', to: '/products?flag=new', cta: 'Khám phá món mới' },
  { title: 'Mua 2 giảm 10%', sub: 'Mua 3 giảm 15% — áp dụng mã khi thanh toán', to: '/products', cta: 'Mua ngay' },
  { title: 'Phin đậm vị', sub: 'Cà phê rang xay nguyên chất', to: '/products?category=phindi', cta: 'Xem PhinĐI' },
];

function Section({ title, link, items, onToast }) {
  if (!items.length) return null;
  return (
    <>
      <div className="section-title"><h2>{title}</h2></div>
      <div className="grid">
        {items.map((p) => <ProductCard key={p._id} p={p} onToast={onToast} />)}
      </div>
      <div className="more"><Link to={link} className="btn outline">Xem tất cả ›</Link></div>
    </>
  );
}

export default function Home() {
  const [cats, setCats] = useState([]);
  const [best, setBest] = useState([]);
  const [fresh, setFresh] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [slide, setSlide] = useState(0);
  const [toast, show] = useToast();
  const { hash } = useLocation();

  useEffect(() => {
    api('/categories').then(setCats).catch(() => {});
    api('/products?flag=best&limit=8').then((d) => setBest(d.items)).catch(() => {});
    api('/products?flag=new&limit=8').then((d) => setFresh(d.items)).catch(() => {});
    api('/coupons/available').then(setCoupons).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setSlide((s) => (s + 1) % BANNERS.length), 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash, coupons, best]);

  const b = BANNERS[slide];

  return (
    <div className="container">
      <div className="home-grid">
        <aside className="sidebar">
          {cats.map((c) => (
            <Link key={c._id} to={`/products?category=${c.slug}`}>☕ {c.name}</Link>
          ))}
        </aside>
        <div className="hero">
          <button className="arrow l" onClick={() => setSlide((slide + BANNERS.length - 1) % BANNERS.length)}>‹</button>
          <div>
            <h1>{b.title}</h1>
            <p>{b.sub}</p>
            <Link to={b.to} className="btn">{b.cta}</Link>
          </div>
          <button className="arrow r" onClick={() => setSlide((slide + 1) % BANNERS.length)}>›</button>
          <div className="dots">
            {BANNERS.map((_, i) => <span key={i} className={i === slide ? 'on' : ''} onClick={() => setSlide(i)} />)}
          </div>
        </div>
      </div>

      <Section title="🔥 Bán chạy nhất" link="/products?flag=best" items={best} onToast={show} />
      <Section title="✨ Món mới" link="/products?flag=new" items={fresh} onToast={show} />

      {coupons.length > 0 && (
        <div id="khuyen-mai">
          <div className="section-title"><h2>Chương trình khuyến mãi</h2></div>
          <div className="grid">
            {coupons.map((c) => (
              <div key={c._id} className="coupon-chip">
                <b>{c.code}</b> — giảm {c.type === 'percent' ? `${c.value}%` : money(c.value)}
                {c.minOrder > 0 && <> cho đơn từ {money(c.minOrder)}</>}
                <div className="muted">HSD: {new Date(c.endDate).toLocaleDateString('vi-VN')}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="about" id="gioi-thieu">
        <div>
          <h2>Về {BRAND}</h2>
          <p>
            Chúng tôi mang đến những ly cà phê đậm vị, trà thơm và bánh ngọt được chuẩn bị mỗi ngày.
            Đặt hàng online, nhận tận nơi — nhanh chóng và tiện lợi. (Hãy thay đoạn giới thiệu này bằng nội dung thương hiệu của bạn.)
          </p>
        </div>
        <div className="img">☕</div>
      </div>
      {toast}
    </div>
  );
}
