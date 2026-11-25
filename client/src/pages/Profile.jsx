import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const emptyAddr = { label: '', fullName: '', phone: '', address: '', isDefault: false };

export default function Profile() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState('info');
  const [info, setInfo] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ oldPassword: '', newPassword: '' });
  const [addresses, setAddresses] = useState([]);
  const [addr, setAddr] = useState(emptyAddr);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const flash = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 2500); };
  const loadAddr = () => api('/auth/me').then((m) => setAddresses(m.addresses || []));
  useEffect(() => { loadAddr(); }, []);

  const saveInfo = async (e) => {
    e.preventDefault();
    try { setUser({ ...user, ...(await api('/auth/me', { method: 'PUT', body: info })) }); flash('success', 'Đã cập nhật thông tin'); }
    catch (er) { flash('error', er.message); }
  };

  const savePw = async (e) => {
    e.preventDefault();
    try { const d = await api('/auth/password', { method: 'PUT', body: pw }); setPw({ oldPassword: '', newPassword: '' }); flash('success', d.message); }
    catch (er) { flash('error', er.message); }
  };

  const saveAddr = async (e) => {
    e.preventDefault();
    try {
      const d = editId
        ? await api(`/auth/addresses/${editId}`, { method: 'PUT', body: addr })
        : await api('/auth/addresses', { method: 'POST', body: addr });
      setAddresses(d); setAddr(emptyAddr); setEditId(null); flash('success', 'Đã lưu địa chỉ');
    } catch (er) { flash('error', er.message); }
  };

  const delAddr = async (id) => setAddresses(await api(`/auth/addresses/${id}`, { method: 'DELETE' }));

  return (
    <div className="container page">
      <h1>Tài khoản của tôi</h1>
      <div className="tabs">
        {[['info', 'Thông tin cá nhân'], ['pw', 'Đổi mật khẩu'], ['addr', 'Địa chỉ giao hàng']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {msg.text && <div className={msg.type}>{msg.text}</div>}

      {tab === 'info' && (
        <form className="form box" onSubmit={saveInfo}>
          <div><label>Email</label><input value={user.email} disabled /></div>
          <div><label>Họ tên</label><input required value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} /></div>
          <div><label>Số điện thoại</label><input value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} /></div>
          <button className="btn">Lưu thay đổi</button>
        </form>
      )}

      {tab === 'pw' && (
        <form className="form box" onSubmit={savePw}>
          <div><label>Mật khẩu hiện tại</label><input type="password" required value={pw.oldPassword} onChange={(e) => setPw({ ...pw, oldPassword: e.target.value })} /></div>
          <div><label>Mật khẩu mới</label><input type="password" required minLength={6} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <button className="btn">Đổi mật khẩu</button>
        </form>
      )}

      {tab === 'addr' && (
        <div className="two-col">
          <div>
            {addresses.length === 0 && <p className="muted">Chưa có địa chỉ nào.</p>}
            {addresses.map((a) => (
              <div className="box" key={a._id} style={{ marginBottom: 10 }}>
                <b>{a.label || 'Địa chỉ'}</b> {a.isDefault && <span className="pill delivered">Mặc định</span>}
                <div>{a.fullName} — {a.phone}</div>
                <div>{a.address}</div>
                <div className="row-actions" style={{ marginTop: 8 }}>
                  <button className="btn sm ghost" onClick={() => { setEditId(a._id); setAddr(a); }}>Sửa</button>
                  <button className="btn sm danger" onClick={() => delAddr(a._id)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
          <form className="form box" onSubmit={saveAddr}>
            <h3 style={{ margin: 0 }}>{editId ? 'Sửa địa chỉ' : 'Thêm địa chỉ'}</h3>
            <div><label>Nhãn (Nhà, Công ty...)</label><input value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} /></div>
            <div><label>Họ tên người nhận</label><input required value={addr.fullName} onChange={(e) => setAddr({ ...addr, fullName: e.target.value })} /></div>
            <div><label>Số điện thoại</label><input required value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} /></div>
            <div><label>Địa chỉ</label><input required value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} /></div>
            <label><input type="checkbox" style={{ width: 'auto' }} checked={!!addr.isDefault} onChange={(e) => setAddr({ ...addr, isDefault: e.target.checked })} /> Đặt làm mặc định</label>
            <div className="row-actions">
              <button className="btn">Lưu</button>
              {editId && <button type="button" className="btn ghost" onClick={() => { setEditId(null); setAddr(emptyAddr); }}>Hủy sửa</button>}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
