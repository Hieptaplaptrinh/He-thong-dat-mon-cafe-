import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money, fmtDate, STATUS_LABEL, PAYMENT_LABEL } from '../utils.js';

const NEXT = {
  pending: [['confirmed', 'Xác nhận đơn'], ['cancelled', 'Hủy đơn']],
  confirmed: [['shipping', 'Giao hàng'], ['cancelled', 'Hủy đơn']],
  shipping: [['delivered', 'Đã giao']],
  delivered: [],
  cancelled: [],
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('');
  const [sel, setSel] = useState(null);
  const [err, setErr] = useState('');

  const load = () =>
    api(`/orders/admin/all${status ? `?status=${status}` : ''}`)
      .then((d) => { setOrders(d); setSel((s) => (s ? d.find((o) => o._id === s._id) || null : s)); })
      .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [status]);

  const act = async (fn) => { try { await fn(); await load(); } catch (e) { alert(e.message); } };
  const setSt = (o, st) => act(() => api(`/orders/${o._id}/status`, { method: 'PUT', body: { status: st } }));
  const pay = (o) => act(() => api(`/orders/${o._id}/pay`, { method: 'PUT' }));

  return (
    <>
      <h1>Quản lý đơn hàng</h1>
      {err && <div className="error">{err}</div>}
      <div className="tabs">
        <button className={!status ? 'on' : ''} onClick={() => setStatus('')}>Tất cả</button>
        {Object.entries(STATUS_LABEL).map(([k, l]) => <button key={k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>)}
      </div>

      <div className="table-wrap box" style={{ padding: 0 }}>
        <table className="tbl">
          <thead><tr><th>Mã</th><th>Khách hàng</th><th>Ngày</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td>{o._id.slice(-8).toUpperCase()}</td>
                <td>
                  {o.table && <span className="pill confirmed">Bàn {o.table}</span>}{' '}
                  {o.user?.name || o.shipping.fullName || 'Khách vãng lai'}
                  <div className="muted">{o.shipping.phone}{!o.user && ' · không đăng nhập'}</div>
                </td>
                <td>{fmtDate(o.createdAt)}</td>
                <td>{money(o.total)}</td>
                <td>{o.paymentMethod} {o.isPaid ? '✅' : '⏳'}</td>
                <td><span className={`pill ${o.status}`}>{STATUS_LABEL[o.status]}</span></td>
                <td><button className="btn sm" onClick={() => setSel(o)}>Chi tiết</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sel && (
        <div className="modal-bg" onClick={() => setSel(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Đơn #{sel._id.slice(-8).toUpperCase()} <span className={`pill ${sel.status}`}>{STATUS_LABEL[sel.status]}</span></h2>
            <p><b>Khách:</b> {sel.user ? `${sel.user.name} (${sel.user.email})` : 'Khách vãng lai (không đăng nhập)'}</p>
            <p>
              <b>{sel.orderType === 'dine_in' ? `Tại bàn ${sel.table}` : 'Giao hàng'}:</b> {sel.shipping.fullName || '—'} {sel.shipping.phone && `— ${sel.shipping.phone}`}
              {sel.orderType === 'delivery' && <><br /><b>Địa chỉ:</b> {sel.shipping.address}</>}
              {sel.shipping.note && <><br /><b>Ghi chú:</b> {sel.shipping.note}</>}
            </p>
            <p><b>Thanh toán:</b> {PAYMENT_LABEL[sel.paymentMethod]} — {sel.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}</p>
            <table className="tbl">
              <tbody>
                {sel.items.map((it) => <tr key={it._id}><td>{it.name}</td><td>{money(it.price)} × {it.qty}</td><td>{money(it.price * it.qty)}</td></tr>)}
              </tbody>
            </table>
            <div className="summary-row"><span>Giảm giá {sel.couponCode ? `(${sel.couponCode})` : ''}</span><span>-{money(sel.discount)}</span></div>
            <div className="summary-row total"><span>Tổng</span><span>{money(sel.total)}</span></div>
            <div className="row-actions" style={{ marginTop: 14 }}>
              {NEXT[sel.status].map(([st, label]) => (
                <button key={st} className={`btn sm ${st === 'cancelled' ? 'danger' : ''}`} onClick={() => setSt(sel, st)}>{label}</button>
              ))}
              {!sel.isPaid && sel.status !== 'cancelled' && <button className="btn sm ghost" onClick={() => pay(sel)}>Xác nhận thanh toán</button>}
              <button className="btn sm ghost" onClick={() => setSel(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
