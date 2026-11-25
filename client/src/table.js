// Bàn đang ngồi (lấy từ mã QR dạng  https://...?table=5) và danh sách đơn của khách vãng lai.
// Lưu trong localStorage của trình duyệt trên điện thoại khách.

export const getTable = () => localStorage.getItem('table') || '';
export const setTable = (t) => localStorage.setItem('table', String(t).trim().slice(0, 20));
export const clearTable = () => localStorage.removeItem('table');

export const getGuestOrders = () => {
  try {
    return JSON.parse(localStorage.getItem('guestOrders')) || [];
  } catch {
    return [];
  }
};

export const addGuestOrder = (order) => {
  const list = getGuestOrders().filter((o) => o.id !== order._id);
  list.unshift({ id: order._id, token: order.trackToken });
  localStorage.setItem('guestOrders', JSON.stringify(list.slice(0, 20)));
};
