export const BRAND = 'COFFEE SHOP'; // đổi tên thương hiệu tại đây

export const money = (n) => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';

export const STATUS_LABEL = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
};

export const PAYMENT_LABEL = {
  COD: 'Thanh toán khi nhận hàng (COD)',
  VNPAY: 'VNPay',
  MOMO: 'MoMo',
};

export const fmtDate = (d) => new Date(d).toLocaleString('vi-VN');

// Ảnh mặc định khi sản phẩm chưa có ảnh
export const placeholder =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#f8d7da"/><text x="50%" y="50%" font-size="64" text-anchor="middle" dominant-baseline="middle">☕</text></svg>`
  );
