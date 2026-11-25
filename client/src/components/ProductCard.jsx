import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { BRAND, money, placeholder } from '../utils.js';

export default function ProductCard({ p, onToast }) {
  const { user, wishlist, toggleWishlist } = useAuth();
  const { add } = useCart();
  const nav = useNavigate();
  const liked = wishlist.includes(String(p._id));

  const heart = async () => {
    if (!user) return nav('/login');
    await toggleWishlist(p._id);
    onToast?.(liked ? 'Đã bỏ khỏi yêu thích' : 'Đã thêm vào yêu thích');
  };

  const addToCart = () => {
    add(p, 1);
    onToast?.('Đã thêm vào giỏ hàng');
  };

  return (
    <div className="card">
      <Link to={`/products/${p._id}`} className="thumb">
        <img src={p.image || placeholder} alt={p.name} onError={(e) => (e.currentTarget.src = placeholder)} />
        {p.isNewItem && <span className="tag-new">MÓN MỚI THỬ NGAY!</span>}
        {p.stock <= 0 && <div className="sold-out">Hết hàng</div>}
      </Link>
      <button className="heart" onClick={heart} title="Yêu thích">{liked ? '❤️' : '🤍'}</button>
      <div className="body">
        <div className="brand">{BRAND}</div>
        <Link to={`/products/${p._id}`} className="name" style={{ display: 'block' }}>{p.name}</Link>
        <div className="price">{money(p.price)}</div>
        <button className="add" disabled={p.stock <= 0} onClick={addToCart} title="Thêm vào giỏ">+</button>
      </div>
    </div>
  );
}
