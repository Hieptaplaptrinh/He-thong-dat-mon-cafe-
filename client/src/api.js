// Hàm gọi API dùng chung. Tự gắn token đăng nhập.
const BASE = '/api';

export async function api(path, { method = 'GET', body, raw } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (raw) return res;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Có lỗi xảy ra');
  return data;
}

// Tải file (ví dụ báo cáo Excel)
export async function download(path, filename) {
  const res = await api(path, { raw: true });
  if (!res.ok) throw new Error('Không tải được file');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
