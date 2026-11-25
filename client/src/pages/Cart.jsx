import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { money, placeholder } from '../utils.js';

export default function Cart() {
  const { items, setQty, remove, subtotal, discount, total, coupon, setCoupon } = useCart();
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [list, setList] = useState([]);

  useEffect(() => { api('/coupons/available').then(setList).catch(() => {}); }, []);

  const apply = async (c = code) => {
    setErr('');
    try {
      const d = await api('/coupons/apply', { method: 'POST', body: { code: c, subtotal } });
      setCoupon(d);
      setCode(d.code);
    } catch (e) {
      setCoupon(null);
      setErr(e.message);
    }
  };

  if (items.length === 0)
    return (
      <div className="container page">
        <h1>Giỏ hàng</h1>
        <p>Giỏ hàng của bạn đang trống.</p>
        <Link to="/products" className="btn">Tiếp tục mua sắm</Link>
      </div>
    );

  return (
    <div className="container page">
      <h1>Giỏ hàng</h1>
      <div className="two-col">
        <div className="table-wrap box" style={{ padding: 0 }}>
          <table className="tbl">
            <thead><tr><th></th><th>Sản phẩm</th><th>Đơn giá</th><th>Số lượng</th><th>Thành tiền</th><th></th></tr></thead>
            <tbody>
              {items.map(({ product: p, qty }) => (
                <tr key={p._id}>
                  <td><img className="mini" src={p.image || placeholder} alt="" onError={(e) => (e.currentTarget.src = placeholder)} /></td>
                  <td><Link to={`/products/${p._id}`}>{p.name}</Link></td>
                  <td>{money(p.price)}</td>
                  <td>
                    <div className="qty">
                      <button onClick={() => setQty(p._id, qty - 1)}>−</button>
                      <span>{qty}</span>
                      <button onClick={() => setQty(p._id, qty + 1)}>+</button>
                    </div>
                  </td>
                  <td><b>{money(p.price * qty)}</b></td>
                  <td><button className="btn sm danger" onClick={() => remove(p._id)}>Xóa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="box">
          <h3 style={{ marginTop: 0 }}>Mã giảm giá</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Nhập mã" />
            <button className="btn sm" onClick={() => apply()}>Áp dụng</button>
          </div>
          {err && <div className="error">{err}</div>}
          {coupon && <div className="success">Đã áp dụng {coupon.code}</div>}
          {list.slice(0, 3).map((c) => (
            <div className="coupon-chip" key={c._id}>
              <b>{c.code}</b> — {c.type === 'percent' ? `giảm ${c.value}%` : `giảm ${money(c.value)}`}
              {c.minOrder > 0 && ` (đơn từ ${money(c.minOrder)})`}
              <div><button className="btn sm ghost" style={{ marginTop: 4 }} onClick={() => apply(c.code)}>Dùng mã</button></div>
            </div>
          ))}
          <div style={{ marginTop: 14 }}>
            <div className="summary-row"><span>Tạm tính</span><span>{money(subtotal)}</span></div>
            <div className="summary-row"><span>Giảm giá</span><span>-{money(discount)}</span></div>
            <div className="summary-row total"><span>Tổng cộng</span><span>{money(total)}</span></div>
          </div>
          <button className="btn" style={{ width: '100%', marginTop: 12 }} onClick={() => nav('/checkout')}>Tiến hành đặt hàng</button>
        </div>
      </div>
    </div>
  );
}
