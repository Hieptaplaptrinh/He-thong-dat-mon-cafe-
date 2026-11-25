import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money, fmtDate, STATUS_LABEL } from '../utils.js';

export default function AdminCustomers() {
  const [list, setList] = useState([]);
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api(`/admin/customers?q=${encodeURIComponent(q)}`).then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const lock = async (c) => {
    await api(`/admin/customers/${c._id}/lock`, { method: 'PUT' });
    load();
    if (detail?.user._id === c._id) setDetail(await api(`/admin/customers/${c._id}`));
  };

  return (
    <>
      <h1>Quản lý khách hàng</h1>
      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <input style={{ maxWidth: 320 }} placeholder="Tìm theo tên, email, SĐT..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn">Tìm</button>
      </form>
      {err && <div className="error">{err}</div>}

      <div className="table-wrap box" style={{ padding: 0 }}>
        <table className="tbl">
          <thead><tr><th>Họ tên</th><th>Email</th><th>SĐT</th><th>Ngày đăng ký</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id}>
                <td>{c.name}</td><td>{c.email}</td><td>{c.phone}</td><td>{fmtDate(c.createdAt)}</td>
                <td>{c.isLocked ? <span className="pill cancelled">Đã khóa</span> : <span className="pill delivered">Hoạt động</span>}</td>
                <td className="row-actions">
                  <button className="btn sm ghost" onClick={async () => setDetail(await api(`/admin/customers/${c._id}`))}>Xem</button>
                  <button className={`btn sm ${c.isLocked ? '' : 'danger'}`} onClick={() => lock(c)}>{c.isLocked ? 'Mở khóa' : 'Khóa'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="modal-bg" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>{detail.user.name}</h2>
            <p>{detail.user.email} · {detail.user.phone || 'Chưa có SĐT'}<br />
              Địa chỉ: {detail.user.addresses.map((a) => a.address).join(' | ') || 'chưa có'}</p>
            <h3>Lịch sử mua hàng ({detail.orders.length})</h3>
            <table className="tbl"><tbody>
              {detail.orders.map((o) => (
                <tr key={o._id}><td>{o._id.slice(-8).toUpperCase()}</td><td>{fmtDate(o.createdAt)}</td><td>{money(o.total)}</td><td><span className={`pill ${o.status}`}>{STATUS_LABEL[o.status]}</span></td></tr>
              ))}
            </tbody></table>
            <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setDetail(null)}>Đóng</button>
          </div>
        </div>
      )}
    </>
  );
}
