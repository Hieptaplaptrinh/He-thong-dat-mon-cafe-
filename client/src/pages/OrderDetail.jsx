import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import { money, fmtDate, STATUS_LABEL, PAYMENT_LABEL } from '../utils.js';

const STEPS = ['pending', 'confirmed', 'shipping', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api(`/orders/${id}`).then(setO).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);

  if (err) return <div className="container page"><div className="error">{err}</div></div>;
  if (!o) return <div className="container page">Đang tải...</div>;

  const cancel = async () => {
    if (!confirm('Bạn chắc chắn muốn hủy đơn này?')) return;
    try { await api(`/orders/${id}/cancel`, { method: 'PUT' }); load(); } catch (e) { alert(e.message); }
  };

  const idx = STEPS.indexOf(o.status);

  return (
    <div className="container page">
      <p><Link to="/orders" style={{ color: 'var(--blue)' }}>‹ Quay lại danh sách</Link></p>
      <h1>Đơn hàng #{o._id.slice(-8).toUpperCase()}</h1>

      {/* Theo dõi trạng thái */}
      <div className="box" style={{ marginBottom: 16 }}>
        {o.status === 'cancelled' ? (
          <span className="pill cancelled">Đơn hàng đã hủy</span>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ flex: 1, minWidth: 100, textAlign: 'center', opacity: i <= idx ? 1 : 0.35 }}>
                <div style={{ fontSize: 22 }}>{i <= idx ? '✅' : '⚪'}</div>
                <div>{STATUS_LABEL[s]}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="table-wrap box" style={{ padding: 0 }}>
          <table className="tbl">
            <thead><tr><th>Sản phẩm</th><th>Đơn giá</th><th>SL</th><th>Thành tiền</th></tr></thead>
            <tbody>
              {o.items.map((it) => (
                <tr key={it._id}>
                  <td><Link to={`/products/${it.product}`}>{it.name}</Link></td>
                  <td>{money(it.price)}</td><td>{it.qty}</td><td>{money(it.price * it.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="box">
          <p><b>Người nhận:</b> {o.shipping.fullName} — {o.shipping.phone}</p>
          <p><b>Địa chỉ:</b> {o.shipping.address}</p>
          {o.shipping.note && <p><b>Ghi chú:</b> {o.shipping.note}</p>}
          <p><b>Ngày đặt:</b> {fmtDate(o.createdAt)}</p>
          <p><b>Thanh toán:</b> {PAYMENT_LABEL[o.paymentMethod]} — {o.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}</p>
          <div className="summary-row"><span>Tạm tính</span><span>{money(o.subtotal)}</span></div>
          <div className="summary-row"><span>Giảm giá {o.couponCode ? `(${o.couponCode})` : ''}</span><span>-{money(o.discount)}</span></div>
          <div className="summary-row total"><span>Tổng cộng</span><span>{money(o.total)}</span></div>
          {o.status === 'pending' && <button className="btn danger" style={{ marginTop: 10 }} onClick={cancel}>Hủy đơn hàng</button>}
          {o.status === 'delivered' && <p className="muted">Bạn có thể đánh giá sản phẩm ở trang chi tiết sản phẩm.</p>}
        </div>
      </div>
    </div>
  );
}
