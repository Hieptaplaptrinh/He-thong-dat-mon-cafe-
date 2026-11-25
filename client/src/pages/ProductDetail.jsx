import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { money, placeholder, fmtDate } from '../utils.js';

const Stars = ({ n }) => <span className="stars">{'★'.repeat(Math.round(n))}{'☆'.repeat(5 - Math.round(n))}</span>;

export default function ProductDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, wishlist, toggleWishlist } = useAuth();
  const { add } = useCart();
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [rv, setRv] = useState({ rating: 5, comment: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [toast, show] = useToast();

  const load = () => {
    api(`/products/${id}`).then(setP).catch(() => setP(false));
    api(`/products/${id}/reviews`).then(setReviews).catch(() => {});
  };
  useEffect(load, [id]);

  if (p === null) return <div className="container page">Đang tải...</div>;
  if (p === false) return <div className="container page">Không tìm thấy sản phẩm. <Link to="/products">Quay lại</Link></div>;

  const liked = wishlist.includes(String(p._id));

  const submitReview = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    try {
      const d = await api(`/products/${id}/reviews`, { method: 'POST', body: rv });
      setMsg({ type: 'success', text: d.message });
      setRv({ rating: 5, comment: '' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="container">
      <div className="detail">
        <div className="pic">
          <img src={p.image || placeholder} alt={p.name} onError={(e) => (e.currentTarget.src = placeholder)} />
        </div>
        <div>
          <div className="muted">{p.category?.name}</div>
          <h1>{p.name}</h1>
          <div><Stars n={p.ratingAvg} /> <span className="muted">({p.ratingCount} đánh giá · đã bán {p.sold})</span></div>
          <div className="price">{money(p.price)}</div>
          <p>{p.description}</p>
          <p className="muted">{p.stock > 0 ? `Còn ${p.stock} sản phẩm` : 'Hết hàng'}</p>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', margin: '16px 0', flexWrap: 'wrap' }}>
            <div className="qty">
              <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span>{qty}</span>
              <button onClick={() => setQty(Math.min(p.stock, qty + 1))}>+</button>
            </div>
            <button className="btn" disabled={p.stock <= 0} onClick={() => { add(p, qty); show('Đã thêm vào giỏ hàng'); }}>Thêm vào giỏ</button>
            <button className="btn ghost" disabled={p.stock <= 0} onClick={() => { add(p, qty); nav('/cart'); }}>Mua ngay</button>
            <button className="btn ghost" onClick={async () => { if (!user) return nav('/login'); await toggleWishlist(p._id); }}>
              {liked ? '❤️ Đã yêu thích' : '🤍 Yêu thích'}
            </button>
          </div>
        </div>
      </div>

      <div className="reviews">
        <h2>Đánh giá của khách hàng</h2>
        {reviews.length === 0 && <p className="muted">Chưa có đánh giá nào.</p>}
        {reviews.map((r) => (
          <div className="review" key={r._id}>
            <b>{r.user?.name || 'Khách hàng'}</b> <Stars n={r.rating} /> <span className="muted">{fmtDate(r.createdAt)}</span>
            <div>{r.comment}</div>
          </div>
        ))}

        <div className="box" style={{ marginTop: 20, maxWidth: 520 }}>
          <h3 style={{ marginTop: 0 }}>Viết đánh giá</h3>
          {!user ? (
            <p>Vui lòng <Link to="/login" style={{ color: 'var(--blue)' }}>đăng nhập</Link> để đánh giá (chỉ khách đã mua hàng).</p>
          ) : (
            <form className="form" onSubmit={submitReview}>
              <div>
                <label>Số sao</label>
                <select value={rv.rating} onChange={(e) => setRv({ ...rv, rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} sao</option>)}
                </select>
              </div>
              <div>
                <label>Nhận xét</label>
                <textarea rows={3} value={rv.comment} onChange={(e) => setRv({ ...rv, comment: e.target.value })} />
              </div>
              {msg.text && <div className={msg.type}>{msg.text}</div>}
              <button className="btn">Gửi đánh giá</button>
            </form>
          )}
        </div>
      </div>
      {toast}
    </div>
  );
}
