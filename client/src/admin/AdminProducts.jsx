import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money, placeholder } from '../utils.js';

const empty = { name: '', description: '', price: '', image: '', category: '', stock: 100, isNewItem: false, isHidden: false };

// Thu nhỏ ảnh về tối đa 600px rồi lưu dạng data URL (đủ cho đồ án; thực tế nên dùng Cloudinary/S3)
function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = img.width * scale; c.height = img.height * scale;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminProducts() {
  const [list, setList] = useState([]);
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState(null);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');

  const load = () => api('/products/admin/all').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); api('/categories').then(setCats).catch(() => {}); }, []);

  const open = (p) => setForm(p ? { ...p, category: p.category?._id || p.category } : { ...empty, category: cats[0]?._id || '' });

  const save = async (e) => {
    e.preventDefault();
    setErr('');
    const body = { ...form, price: Number(form.price), stock: Number(form.stock) };
    delete body._id; delete body.createdAt; delete body.updatedAt; delete body.__v;
    try {
      if (form._id) await api(`/products/${form._id}`, { method: 'PUT', body });
      else await api('/products', { method: 'POST', body });
      setForm(null); load();
    } catch (e2) { setErr(e2.message); }
  };

  const patch = async (p, data) => { await api(`/products/${p._id}`, { method: 'PUT', body: data }); load(); };
  const del = async (p) => { if (confirm(`Xóa "${p.name}"?`)) { await api(`/products/${p._id}`, { method: 'DELETE' }); load(); } };

  const shown = list.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>Quản lý sản phẩm</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={{ width: 220 }} placeholder="Tìm sản phẩm..." value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" onClick={() => open(null)}>+ Thêm sản phẩm</button>
        </div>
      </div>
      {err && !form && <div className="error">{err}</div>}

      <div className="table-wrap box" style={{ padding: 0 }}>
        <table className="tbl">
          <thead><tr><th></th><th>Tên</th><th>Danh mục</th><th>Giá</th><th>Tồn kho</th><th>Đã bán</th><th>Hiển thị</th><th></th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p._id} style={{ opacity: p.isHidden ? 0.55 : 1 }}>
                <td><img className="mini" src={p.image || placeholder} alt="" onError={(e) => (e.currentTarget.src = placeholder)} /></td>
                <td>{p.name} {p.isNewItem && <span className="pill confirmed">Mới</span>}</td>
                <td>{p.category?.name}</td>
                <td>{money(p.price)}</td>
                <td style={{ color: p.stock < 10 ? 'var(--price)' : undefined }}>{p.stock}</td>
                <td>{p.sold}</td>
                <td><button className="btn sm ghost" onClick={() => patch(p, { isHidden: !p.isHidden })}>{p.isHidden ? 'Đang ẩn' : 'Đang hiện'}</button></td>
                <td className="row-actions">
                  <button className="btn sm" onClick={() => open(p)}>Sửa</button>
                  <button className="btn sm danger" onClick={() => del(p)}>Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="modal-bg" onClick={() => setForm(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2 style={{ marginTop: 0 }}>{form._id ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h2>
            <div className="form wide">
              <div className="full"><label>Tên *</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label>Giá bán (đ) *</label><input type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div><label>Tồn kho</label><input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
              <div className="full">
                <label>Danh mục *</label>
                <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="" disabled>-- Chọn --</option>
                  {cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="full">
                <label>Hình ảnh (upload hoặc dán link)</label>
                <input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files[0]; if (f) setForm({ ...form, image: await readImage(f) }); }} />
                <input style={{ marginTop: 6 }} placeholder="https://..." value={form.image?.startsWith('data:') ? '' : form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
                {form.image && <img src={form.image} alt="" style={{ height: 80, marginTop: 6, borderRadius: 6 }} />}
              </div>
              <div className="full"><label>Mô tả</label><textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <label><input type="checkbox" style={{ width: 'auto' }} checked={form.isNewItem} onChange={(e) => setForm({ ...form, isNewItem: e.target.checked })} /> Món mới</label>
              <label><input type="checkbox" style={{ width: 'auto' }} checked={form.isHidden} onChange={(e) => setForm({ ...form, isHidden: e.target.checked })} /> Ẩn khỏi cửa hàng</label>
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
