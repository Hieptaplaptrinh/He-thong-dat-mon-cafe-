import { useEffect, useState } from 'react';
import { api } from '../api.js';

const PERM_LABEL = {
  products: 'Sản phẩm', orders: 'Đơn hàng', customers: 'Khách hàng',
  coupons: 'Khuyến mãi', categories: 'Danh mục', reports: 'Báo cáo / Dashboard',
};

const empty = { name: '', email: '', password: '', phone: '', role: 'staff', permissions: [] };

export default function AdminStaff() {
  const [staff, setStaff] = useState([]);
  const [perms, setPerms] = useState([]);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api('/admin/staff').then((d) => { setStaff(d.staff); setPerms(d.allPermissions); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const toggle = (p) =>
    setForm({ ...form, permissions: form.permissions.includes(p) ? form.permissions.filter((x) => x !== p) : [...form.permissions, p] });

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      if (form._id) await api(`/admin/staff/${form._id}`, { method: 'PUT', body: { name: form.name, phone: form.phone, role: form.role, permissions: form.permissions } });
      else await api('/admin/staff', { method: 'POST', body: form });
      setForm(null); load();
    } catch (e2) { setErr(e2.message); }
  };

  const lock = async (s) => {
    try { await api(`/admin/staff/${s._id}`, { method: 'PUT', body: { isLocked: !s.isLocked } }); load(); } catch (e) { alert(e.message); }
  };

  return (
    <>
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>Nhân viên & phân quyền</h1>
        <button className="btn" onClick={() => setForm({ ...empty })}>+ Tạo tài khoản nhân viên</button>
      </div>
      {err && !form && <div className="error">{err}</div>}
      <div className="table-wrap box" style={{ padding: 0 }}>
        <table className="tbl">
          <thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Quyền truy cập</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s._id}>
                <td>{s.name}</td><td>{s.email}</td>
                <td>{s.role === 'admin' ? <span className="pill confirmed">Admin</span> : <span className="pill">Nhân viên</span>}</td>
                <td>{s.role === 'admin' ? 'Toàn quyền' : s.permissions.map((p) => PERM_LABEL[p]).join(', ') || '—'}</td>
                <td>{s.isLocked ? <span className="pill cancelled">Đã khóa</span> : <span className="pill delivered">Hoạt động</span>}</td>
                <td className="row-actions">
                  <button className="btn sm" onClick={() => setForm({ ...s })}>Sửa</button>
                  <button className="btn sm danger" onClick={() => lock(s)}>{s.isLocked ? 'Mở khóa' : 'Khóa'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="modal-bg" onClick={() => setForm(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2 style={{ marginTop: 0 }}>{form._id ? 'Sửa nhân viên' : 'Tạo tài khoản nhân viên'}</h2>
            <div className="form wide">
              <div><label>Họ tên *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label>SĐT</label><input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label>Email *</label><input type="email" required disabled={!!form._id} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              {!form._id && <div><label>Mật khẩu *</label><input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>}
              <div className="full"><label>Vai trò</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="staff">Nhân viên (theo quyền được cấp)</option>
                  <option value="admin">Admin (toàn quyền)</option>
                </select>
              </div>
              {form.role === 'staff' && (
                <div className="full">
                  <label>Phân quyền truy cập chức năng</label>
                  {perms.map((p) => (
                    <label key={p} style={{ fontWeight: 400 }}>
                      <input type="checkbox" style={{ width: 'auto' }} checked={form.permissions.includes(p)} onChange={() => toggle(p)} /> {PERM_LABEL[p]}
                    </label>
                  ))}
                </div>
              )}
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
