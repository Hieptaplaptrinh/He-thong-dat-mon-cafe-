import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { getGuestOrders } from '../table.js';
import { money, fmtDate, STATUS_LABEL, PAYMENT_LABEL } from '../utils.js';

const STEPS = ['pending', 'confirmed', 'shipping', 'delivered'];

// Danh sách đơn đã đặt trên thiết bị này (không cần đăng nhập)
export function TrackList() {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    const saved = getGuestOrders();
    Promise.all(
      saved.map((s) => api(`/orders/track/${s.id}?token=${s.token}`).then((o) => ({ ...o, _token: s.token })).catch(() => null))
    ).then((r) => setRows(r.filter(Boolean)));
  }, []);

  return (
    <div className="container page">
      <h1>Đơn hàng của tôi</h1>
      <p className="muted">Hiển thị các đơn bạn đã đặt trên thiết bị này. Đăng nhập để xem toàn bộ lịch sử trên mọi thiết bị.</p>
      {rows === null ? <p>Đang tải...</p> : rows.length === 0 ? <p>Chưa có đơn nào. <Link to="/products" style={{ color: 'var(--blue)' }}>Xem thực đơn</Link></p> : (
        <div className="table-wrap box" style={{ padding: 0 }}>
          <table className="tbl">
            <thead><tr><th>Mã đơn</th><th>Thời gian</th><th>Bàn</th><th>Tổng</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o._id}>
                  <td>{o._id.slice(-8).toUpperCase()}</td>
                  <td>{fmtDate(o.createdAt)}</td>
                  <td>{o.table || '—'}</td>
                  <td>{money(o.total)}</td>
                  <td><span className={`pill ${o.status}`}>{STATUS_LABEL[o.status]}</span></td>
                  <td><Link className="btn sm ghost" to={`/track/${o._id}?token=${o._token}`}>Chi tiết</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Chi tiết + theo dõi trạng thái (tự cập nhật mỗi 10 giây)
export function TrackDetail() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const token = sp.get('token') || '';
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');

  const load = () =>
    api(`/orders/track/${id}?token=${token}`).then(setO).catch((e) => setErr(e.message));

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [id, token]);

  const cancel = async () => {
    if (!confirm('Bạn chắc chắn muốn hủy đơn này?')) return;
    try { setO(await api(`/orders/track/${id}/cancel?token=${token}`, { method: 'PUT' })); } catch (e) { alert(e.message); }
  };

  if (err) return <div className="container page"><div className="error">{err}</div><Link to="/track" style={{ color: 'var(--blue)' }}>‹ Danh sách đơn</Link></div>;
  if (!o) return <div className="container page">Đang tải...</div>;

  const idx = STEPS.indexOf(o.status);

  return (
    <div className="container page">
      <p><Link to="/track" style={{ color: 'var(--blue)' }}>‹ Danh sách đơn</Link></p>
      <h1>Đơn #{o._id.slice(-8).toUpperCase()} {o.table && <span className="pill confirmed">Bàn {o.table}</span>}</h1>

      <div className="box" style={{ marginBottom: 16 }}>
        {o.status === 'cancelled' ? (
          <span className="pill cancelled">Đơn hàng đã hủy</span>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ flex: 1, minWidth: 90, textAlign: 'center', opacity: i <= idx ? 1 : 0.35 }}>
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
            <thead><tr><th>Món</th><th>Đơn giá</th><th>SL</th><th>Thành tiền</th></tr></thead>
            <tbody>
              {o.items.map((it) => (
                <tr key={it._id}><td>{it.name}</td><td>{money(it.price)}</td><td>{it.qty}</td><td>{money(it.price * it.qty)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="box">
          <p><b>Thời gian:</b> {fmtDate(o.createdAt)}</p>
          {o.orderType === 'delivery' ? (
            <p><b>Giao tới:</b> {o.shipping.fullName} — {o.shipping.phone}<br />{o.shipping.address}</p>
          ) : (
            o.shipping.fullName && <p><b>Khách:</b> {o.shipping.fullName}</p>
          )}
          {o.shipping.note && <p><b>Ghi chú:</b> {o.shipping.note}</p>}
          <p><b>Thanh toán:</b> {PAYMENT_LABEL[o.paymentMethod]} — {o.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}</p>
          <div className="summary-row"><span>Giảm giá {o.couponCode ? `(${o.couponCode})` : ''}</span><span>-{money(o.discount)}</span></div>
          <div className="summary-row total"><span>Tổng cộng</span><span>{money(o.total)}</span></div>
          {o.status === 'pending' && <button className="btn danger" style={{ marginTop: 10 }} onClick={cancel}>Hủy đơn hàng</button>}
          <p className="muted" style={{ marginTop: 10 }}>Trang tự cập nhật trạng thái mỗi 10 giây.</p>
        </div>
      </div>
    </div>
  );
}
