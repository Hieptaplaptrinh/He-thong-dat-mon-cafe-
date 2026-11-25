import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });
  const [wishlist, setWishlist] = useState([]); // mảng id sản phẩm

  const save = (u, token) => {
    if (token) localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  };

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setWishlist([]);
  }, []);

  const login = async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    save(d.user, d.token);
    return d.user;
  };

  const register = async (form) => {
    const d = await api('/auth/register', { method: 'POST', body: form });
    save(d.user, d.token);
    return d.user;
  };

  // Tải lại thông tin + danh sách yêu thích mỗi khi đăng nhập
  useEffect(() => {
    if (!user) return;
    api('/auth/me')
      .then((me) => {
        setWishlist((me.wishlist || []).map(String));
        save({ _id: me._id, name: me.name, email: me.email, phone: me.phone, role: me.role, permissions: me.permissions }, null);
      })
      .catch(() => logout());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const toggleWishlist = async (productId) => {
    if (!user) return false;
    const d = await api(`/auth/wishlist/${productId}`, { method: 'POST' });
    setWishlist(d.wishlist.map(String));
    return true;
  };

  const isStaff = user && ['admin', 'staff'].includes(user.role);

  return (
    <AuthContext.Provider value={{ user, isStaff, login, register, logout, wishlist, toggleWishlist, setUser: (u) => save(u) }}>
      {children}
    </AuthContext.Provider>
  );
}
