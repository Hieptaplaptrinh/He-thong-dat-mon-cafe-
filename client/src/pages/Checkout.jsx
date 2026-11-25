import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { addGuestOrder } from '../table.js';
import { money, PAYMENT_LABEL } from '../utils.js';

// Đặt hàng KHÔNG cần đăng nhập.
// - Có bàn (quét QR): chỉ cần bấm đặt, tên/SĐT tuỳ chọn.
// - Không có bàn: giao tận nơi, cần tên + SĐT + địa chỉ.
export default function Checkout() {
  const { user } = useAuth();
  const { table } = useOutletContext();
  const { items, subtotal, discount, total, coupon, clear } = useCart();
  const nav = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ fullName: user?.name || '', phone: user?.phone || '', address: '', note: '' });
  const [payment, setPayment] = useState('COD');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  // Nếu đã đăng nhập thì gợi ý địa chỉ đã lưu
  useEffect(() => {
    if (!user) return;
    api('/auth/me').then((me) => {
      setAddresses(me.addresses || []);
      const def = (me.addresses || []).find((a) => a.isDefault);
      if (def) setForm((f) => ({ ...f, fullName: def.fullName, phone: def.phone, address: def.address }));
    }).catch(() => {});
  }, [user]);

  const pick = (id) => {
    const a = addresses.find((x) => x._id === id);
    if (a) setForm({ ...form, fullName: a.fullName, phone: a.phone, address: a.address });
  };

  const payLabel = (m) => (m === 'COD' ? (table ? 'Thanh toán tại quầy / khi nhân viên mang món ra' : PAYMENT_LABEL.COD) : PAYMENT_LABEL[m]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const order = await api('/orders', {
        method: 'POST',
        body: {
          items: items.map((i) => ({ product: i.product._id, qty: i.qty })),
          shipping: form,
          paymentMethod: payment,
          couponCode: coupon?.code,
          table: table || undefined,
        },
      });
      if (!user) addGuestOrder(order); // nhớ đơn này trên thiết bị để theo dõi
      clear();
      setDone(order);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    const trackUrl = user ? `/orders/${done._id}` : `/track/${done._id}?token=${done.trackToken}`;
    return (
      <div className="container page">
        <div className="box" style={{ maxWidth: 560, margin: '0 auto' }}>
          <h1>✅ Đặt hàng thành công</h1>
          <p>Mã đơn: <b>{done._id.slice(-8).toUpperCase()}</b> {done.table && <>— <b>Bàn {done.table}</b></>}</p>
          <p>Tổng thanh toán: <b>{money(done.total)}</b> — {payLabel(done.paymentMethod)}</p>
          {done.paymentMethod !== 'COD' && (
            <p className="muted">Chế độ demo: chưa kết nối cổng thanh toán thật. Nhân viên sẽ xác nhận thanh toán cho đơn này.</p>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => nav(trackUrl)}>Theo dõi đơn hàng</button>
            <button className="btn ghost" onClick={() => nav('/products')}>Gọi thêm món</button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0)
    return <div className="container page"><h1>Thanh toán</h1><p>Giỏ hàng trống. <Link to="/products" style={{ color: 'var(--blue)' }}>Xem thực đơn</Link></p></div>;

  return (
    <div className="container page">
      <h1>{table ? `Xác nhận gọi món — Bàn ${table}` : 'Đặt hàng & thanh toán'}</h1>
      <form className="two-col" onSubmit={submit}>
        <div className="box">
          {table ? (
            <>
              <h3 style={{ marginTop: 0 }}>Thông tin (không bắt buộc)</h3>
              <div className="form" style={{ maxWidth: 'none' }}>
                <div><label>Tên của bạn</label><input placeholder="Để trống nếu không muốn nhập" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
                <div><label>Số điện thoại</label><input placeholder="Để nhân viên gọi khi cần" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><label>Ghi chú cho quán</label><textarea rows={2} placeholder="Ít đường, không đá..." value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
              </div>
            </>
          ) : (
            <>
              <h3 style={{ marginTop: 0 }}>Thông tin người nhận</h3>
              {!user && <p className="muted">Bạn không cần đăng nhập. Điền thông tin và đặt hàng ngay.</p>}
              {addresses.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <label style={{ fontSize: 13 }}>Chọn địa chỉ đã lưu</label>
                  <select defaultValue="" onChange={(e) => pick(e.target.value)}>
                    <option value="" disabled>-- Chọn địa chỉ --</option>
                    {addresses.map((a) => <option key={a._id} value={a._id}>{a.label ? `${a.label} — ` : ''}{a.address}</option>)}
                  </select>
                </div>
              )}
              <div className="form" style={{ maxWidth: 'none' }}>
                <div><label>Họ tên *</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
                <div><label>Số điện thoại *</label><input required pattern="[0-9]{9,11}" title="9–11 chữ số" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div><label>Địa chỉ giao hàng *</label><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                <div><label>Ghi chú</label><textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
              </div>
            </>
          )}

          <h3>Phương thức thanh toán</h3>
          {['COD', 'VNPAY', 'MOMO'].map((m) => (
            <label key={m} className={`pay-opt ${payment === m ? 'on' : ''}`}>
              <input type="radio" name="pay" checked={payment === m} onChange={() => setPayment(m)} />
              {payLabel(m)}
            </label>
          ))}
        </div>

        <div className="box">
          <h3 style={{ marginTop: 0 }}>Đơn hàng ({items.length} món)</h3>
          {items.map(({ product: p, qty }) => (
            <div className="summary-row" key={p._id}><span>{p.name} × {qty}</span><span>{money(p.price * qty)}</span></div>
          ))}
          <div className="summary-row"><span>Tạm tính</span><span>{money(subtotal)}</span></div>
          <div className="summary-row"><span>Giảm giá {coupon ? `(${coupon.code})` : ''}</span><span>-{money(discount)}</span></div>
          <div className="summary-row total"><span>Tổng cộng</span><span>{money(total)}</span></div>
          {err && <div className="error">{err}</div>}
          <button className="btn" style={{ width: '100%', marginTop: 12 }} disabled={busy}>{busy ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}</button>
        </div>
      </form>
    </div>
  );
}
