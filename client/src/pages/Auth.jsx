import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const u = await login(f.email, f.password);
      nav(loc.state?.from || (['admin', 'staff'].includes(u.role) ? '/admin' : '/'), { replace: true });
    } catch (e2) { setErr(e2.message); }
  };

  return (
    <div className="container">
      <div className="box auth-box">
        <h2 style={{ marginTop: 0 }}>Đăng nhập</h2>
        <form className="form" onSubmit={submit}>
          <div><label>Email</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><label>Mật khẩu</label><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          {err && <div className="error">{err}</div>}
          <button className="btn">Đăng nhập</button>
        </form>
        <p><Link to="/forgot-password" style={{ color: 'var(--blue)' }}>Quên mật khẩu?</Link></p>
        <p>Chưa có tài khoản? <Link to="/register" style={{ color: 'var(--blue)' }}>Đăng ký</Link></p>
      </div>
    </div>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (f.password !== f.confirm) return setErr('Mật khẩu nhập lại không khớp');
    try {
      await register({ name: f.name, email: f.email, phone: f.phone, password: f.password });
      nav('/', { replace: true });
    } catch (e2) { setErr(e2.message); }
  };

  return (
    <div className="container">
      <div className="box auth-box">
        <h2 style={{ marginTop: 0 }}>Đăng ký tài khoản</h2>
        <form className="form" onSubmit={submit}>
          <div><label>Họ tên</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label>Email</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><label>Số điện thoại</label><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
          <div><label>Mật khẩu (tối thiểu 6 ký tự)</label><input type="password" required minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          <div><label>Nhập lại mật khẩu</label><input type="password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></div>
          {err && <div className="error">{err}</div>}
          <button className="btn">Đăng ký</button>
        </form>
        <p>Đã có tài khoản? <Link to="/login" style={{ color: 'var(--blue)' }}>Đăng nhập</Link></p>
      </div>
    </div>
  );
}

// Quên mật khẩu (demo: hiển thị link đặt lại ngay trên trang; thực tế sẽ gửi email)
export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setRes(null);
    try { setRes(await api('/auth/forgot-password', { method: 'POST', body: { email } })); } catch (e2) { setErr(e2.message); }
  };

  return (
    <div className="container">
      <div className="box auth-box">
        <h2 style={{ marginTop: 0 }}>Quên mật khẩu</h2>
        <form className="form" onSubmit={submit}>
          <div><label>Email đã đăng ký</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {err && <div className="error">{err}</div>}
          <button className="btn">Gửi yêu cầu</button>
        </form>
        {res && (
          <div className="success" style={{ marginTop: 12 }}>
            {res.message}.<br />
            (Demo) <Link to={`/reset-password/${res.resetToken}`} style={{ color: 'var(--blue)' }}>Bấm vào đây để đặt lại mật khẩu</Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await api(`/auth/reset-password/${token}`, { method: 'POST', body: { password } });
      alert('Đổi mật khẩu thành công, hãy đăng nhập lại');
      nav('/login');
    } catch (e2) { setErr(e2.message); }
  };

  return (
    <div className="container">
      <div className="box auth-box">
        <h2 style={{ marginTop: 0 }}>Đặt lại mật khẩu</h2>
        <form className="form" onSubmit={submit}>
          <div><label>Mật khẩu mới</label><input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          {err && <div className="error">{err}</div>}
          <button className="btn">Đổi mật khẩu</button>
        </form>
      </div>
    </div>
  );
}
