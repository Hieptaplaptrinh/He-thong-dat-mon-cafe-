import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { money, fmtDate, STATUS_LABEL } from '../utils.js';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api('/orders/mine').then(setOrders).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!confirm('Bạn chắc chắn muốn hủy đơn này?')) return;
    try { await api(`/orders/${id}/cancel`, { method: 'PUT' }); load(); } catch (e) { alert(e.message); }
  };

  return (
    <div className="container page">
      <h1>Đơn hàng của tôi</h1>
      {err && <div className="error">{err}</div>}
      {orders === null ? <p>Đang tải...</p> : orders.length === 0 ? <p>Bạn chưa có đơn hàng nào.</p> : (
        <div className="table-wrap box" style={{ padding: 0 }}>
          <table className="tbl">
            <thead><tr><th>Mã đơn</th><th>Ngày đặt</th><th>Tổng tiền</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>{o._id.slice(-8).toUpperCase()}</td>
                  <td>{fmtDate(o.createdAt)}</td>
                  <td>{money(o.total)}</td>
                  <td><span className={`pill ${o.status}`}>{STATUS_LABEL[o.status]}</span></td>
                  <td className="row-actions">
                    <Link className="btn sm ghost" to={`/orders/${o._id}`}>Chi tiết</Link>
                    {o.status === 'pending' && <button className="btn sm danger" onClick={() => cancel(o._id)}>Hủy đơn</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
