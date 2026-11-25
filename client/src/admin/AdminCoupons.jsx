import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from '../utils.js';

const today = () => new Date().toISOString().slice(0, 10);
const inMonth = () => { const d = new Date(); d.setMonth(d.getMonth() + 1); return d.toISOString().slice(0, 10); };
const empty = () => ({ code: '', type: 'percent', value: 10, minOrder: 0, quantity: 100, startDate: today(), endDate: inMonth(), isActive: true });

export default function AdminCoupons() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api('/coupons').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    const body = {
      ...form,
      value: Number(form.value), minOrder: Number(form.minOrder), quantity: Number(form.quantity),
      startDate: new Date(form.startDate), endDate: new Date(form.endDate + 'T23:59:59'),
    };
    delete body._id; delete body.used; delete body.createdAt; delete body.updatedAt; delete body.__v;
    try {
      if (form._id) await api(`/coupons/${form._id}`, { method: 'PUT', body });
      else await api('/coupons', { method: 'POST', body });
      setForm(null); load();
    } catch (e2) { setErr(e2.message); }
  };

  const edit = (c) => setForm({ ...c, startDate: c.startDate.slice(0, 10), endDate: c.endDate.slice(0, 10) });
  const del = async (c) => { if (confirm(`Xóa mã ${c.code}?`)) { await api(`/coupons/${c._id}`, { method: 'DELETE' }); load(); } };

  return (
    <>
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>Quản lý khuyến mãi</h1>
        <button className="btn" onClick={() => setForm(empty())}>+ Tạo mã giảm giá</button>
      </div>
      {err && !form && <div className="error">{err}</div>}
      <div className="table-wrap box" style={{ padding: 0 }}>
        <table className="tbl">
          <thead><tr><th>Mã</th><th>Giảm</th><th>Đơn tối thiểu</th><th>Đã dùng / SL</th><th>Thời gian</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id}>
                <td><b>{c.code}</b></td>
                <td>{c.type === 'percent' ? `${c.value}%` : money(c.value)}</td>
                <td>{money(c.minOrder)}</td>
                <td>{c.used} / {c.quantity}</td>
                <td>{new Date(c.startDate).toLocaleDateString('vi-VN')} – {new Date(c.endDate).toLocaleDateString('vi-VN')}</td>
                <td>{c.isActive ? <span className="pill delivered">Bật</span> : <span className="pill cancelled">Tắt</span>}</td>
                <td className="row-actions">
                  <button className="btn sm" onClick={() => edit(c)}>Sửa</button>
                  <button className="btn sm danger" onClick={() => del(c)}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="modal-bg" onClick={() => setForm(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2 style={{ marginTop: 0 }}>{form._id ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}</h2>
            <div className="form wide">
              <div><label>Mã *</label><input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></div>
              <div><label>Loại</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="percent">Giảm theo %</option><option value="fixed">Giảm số tiền cố định</option>
                </select>
              </div>
              <div><label>Giá trị ({form.type === 'percent' ? '%' : 'đ'})</label><input type="number" min="0" required value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
              <div><label>Đơn tối thiểu (đ)</label><input type="number" min="0" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} /></div>
              <div><label>Số lượng mã</label><input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
              <div />
              <div><label>Bắt đầu</label><input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
              <div><label>Kết thúc</label><input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
              <label><input type="checkbox" style={{ width: 'auto' }} checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Đang bật</label>
            </div>
            {err && <div className="error">{err}</div>}
            <div className="row-actions" style={{ marginTop: 14 }}>
              <button className="btn">Lưu</button>
              <button type="button" className="btn ghost" onClick={() => setForm(null)}>Đóng</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
