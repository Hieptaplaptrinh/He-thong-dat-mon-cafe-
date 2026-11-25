import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function AdminCategories() {
  const [list, setList] = useState([]);
  const [counts, setCounts] = useState({});
  const [name, setName] = useState('');
  const [editId, setEditId] = useState(null);
  const [err, setErr] = useState('');

  const load = async () => {
    setList(await api('/categories'));
    // Phân loại sản phẩm: đếm số sản phẩm mỗi danh mục
    try {
      const all = await api('/products/admin/all');
      const m = {};
      all.forEach((p) => { const id = p.category?._id; if (id) m[id] = (m[id] || 0) + 1; });
      setCounts(m);
    } catch { /* nhân viên không có quyền products thì bỏ qua */ }
  };
  useEffect(() => { load().catch((e) => setErr(e.message)); }, []);

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      if (editId) await api(`/categories/${editId}`, { method: 'PUT', body: { name } });
      else await api('/categories', { method: 'POST', body: { name } });
      setName(''); setEditId(null); load();
    } catch (e2) { setErr(e2.message); }
  };

  const del = async (c) => {
    if (!confirm(`Xóa danh mục "${c.name}"?`)) return;
    try { await api(`/categories/${c._id}`, { method: 'DELETE' }); load(); } catch (e) { alert(e.message); }
  };

  return (
    <>
      <h1>Quản lý danh mục</h1>
      <form className="toolbar" onSubmit={save}>
        <input style={{ maxWidth: 320 }} required placeholder="Tên danh mục" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">{editId ? 'Cập nhật' : 'Thêm danh mục'}</button>
        {editId && <button type="button" className="btn ghost" onClick={() => { setEditId(null); setName(''); }}>Hủy</button>}
      </form>
      {err && <div className="error">{err}</div>}
      <div className="table-wrap box" style={{ padding: 0 }}>
        <table className="tbl">
          <thead><tr><th>Tên</th><th>Slug</th><th>Số sản phẩm</th><th></th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c._id}>
                <td>{c.name}</td><td>{c.slug}</td><td>{counts[c._id] || 0}</td>
                <td className="row-actions">
                  <button className="btn sm" onClick={() => { setEditId(c._id); setName(c.name); }}>Sửa</button>
                  <button className="btn sm danger" onClick={() => del(c)}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
