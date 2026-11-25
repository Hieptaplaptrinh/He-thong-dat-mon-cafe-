const router = require('express').Router();
const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const couponRoutes = require('./coupons');
const { protect, optionalAuth, staffOnly } = require('../middleware/auth');

const NEXT_STATUS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['delivered'],
  delivered: [],
  cancelled: [],
};

// Hoàn kho khi hủy đơn
async function restock(order) {
  for (const it of order.items) {
    await Product.findByIdAndUpdate(it.product, { $inc: { stock: it.qty, sold: -it.qty } });
  }
  if (order.couponCode) await Coupon.findOneAndUpdate({ code: order.couponCode }, { $inc: { used: -1 } });
}

// Đặt hàng — đăng nhập hoặc KHÔNG (khách quét QR)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { items, shipping = {}, paymentMethod = 'COD', couponCode, table } = req.body;
    if (!items || !items.length) return res.status(400).json({ message: 'Giỏ hàng trống' });

    const orderType = table ? 'dine_in' : 'delivery';
    const tableName = table ? String(table).trim().slice(0, 20) : undefined;

    // Giao hàng cần đủ thông tin; gọi món tại bàn chỉ cần tên/SĐT tuỳ chọn
    if (orderType === 'delivery' && (!shipping.fullName || !shipping.phone || !shipping.address))
      return res.status(400).json({ message: 'Vui lòng nhập đủ thông tin người nhận' });

    const info = {
      fullName: String(shipping.fullName || '').trim().slice(0, 80) || (tableName ? `Khách bàn ${tableName}` : ''),
      phone: String(shipping.phone || '').trim().slice(0, 20),
      address: orderType === 'dine_in' ? `Tại bàn ${tableName}` : String(shipping.address).trim().slice(0, 200),
      note: String(shipping.note || '').trim().slice(0, 300),
    };

    // Giá lấy từ DB, không tin giá từ client
    const lines = [];
    let subtotal = 0;
    for (const it of items) {
      const p = await Product.findById(it.product);
      const qty = Number(it.qty);
      if (!p || p.isHidden) return res.status(400).json({ message: 'Có sản phẩm không còn bán' });
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) return res.status(400).json({ message: 'Số lượng không hợp lệ' });
      if (p.stock < qty) return res.status(400).json({ message: `"${p.name}" chỉ còn ${p.stock} sản phẩm` });
      lines.push({ product: p._id, name: p.name, image: p.image, price: p.price, qty });
      subtotal += p.price * qty;
    }

    let discount = 0;
    let usedCode;
    if (couponCode) {
      try {
        const r = await couponRoutes.validateCoupon(couponCode, subtotal);
        discount = r.discount;
        usedCode = r.coupon.code;
      } catch (e) {
        return res.status(400).json({ message: e.message });
      }
    }

    // Trừ kho
    for (const l of lines) {
      await Product.findByIdAndUpdate(l.product, { $inc: { stock: -l.qty, sold: l.qty } });
    }
    if (usedCode) await Coupon.findOneAndUpdate({ code: usedCode }, { $inc: { used: 1 } });

    const order = await Order.create({
      user: req.user ? req.user._id : null,
      trackToken: crypto.randomBytes(12).toString('hex'),
      orderType,
      table: tableName,
      items: lines,
      shipping: info,
      paymentMethod,
      couponCode: usedCode,
      subtotal,
      discount,
      total: subtotal - discount,
    });
    res.status(201).json(order);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ----- Khách vãng lai: xem / hủy đơn bằng mã bí mật (không cần đăng nhập) -----
async function findGuestOrder(id, token) {
  if (!/^[a-f\d]{24}$/i.test(id) || !token) return null;
  return Order.findOne({ _id: id, trackToken: String(token) });
}

router.get('/track/:id', async (req, res) => {
  const o = await findGuestOrder(req.params.id, req.query.token);
  if (!o) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
  res.json(o);
});

router.put('/track/:id/cancel', async (req, res) => {
  const o = await findGuestOrder(req.params.id, req.query.token);
  if (!o) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
  if (o.status !== 'pending') return res.status(400).json({ message: 'Chỉ hủy được đơn đang chờ xác nhận' });
  o.status = 'cancelled';
  await o.save();
  await restock(o);
  res.json(o);
});

// Lịch sử của tôi
router.get('/mine', protect, async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

// Admin: tất cả đơn (đặt trước /:id)
router.get('/admin/all', protect, staffOnly('orders'), async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  res.json(await Order.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }));
});

router.get('/:id', protect, async (req, res) => {
  try {
    const o = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!o) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    const isStaff = ['admin', 'staff'].includes(req.user.role);
    if (!isStaff && (!o.user || String(o.user._id) !== String(req.user._id)))
      return res.status(403).json({ message: 'Không có quyền xem đơn này' });
    res.json(o);
  } catch {
    res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
  }
});

// Khách (đã đăng nhập) hủy đơn — chỉ khi còn chờ xác nhận
router.put('/:id/cancel', protect, async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o || !o.user || String(o.user) !== String(req.user._id)) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
  if (o.status !== 'pending') return res.status(400).json({ message: 'Chỉ hủy được đơn đang chờ xác nhận' });
  o.status = 'cancelled';
  await o.save();
  await restock(o);
  res.json(o);
});

// Admin: cập nhật trạng thái
router.put('/:id/status', protect, staffOnly('orders'), async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
  const { status } = req.body;
  if (!NEXT_STATUS[o.status].includes(status))
    return res.status(400).json({ message: `Không thể chuyển từ "${o.status}" sang "${status}"` });
  o.status = status;
  if (status === 'delivered' && o.paymentMethod === 'COD') {
    o.isPaid = true;
    o.paidAt = new Date();
  }
  await o.save();
  if (status === 'cancelled') await restock(o);
  res.json(o);
});

// Admin: xác nhận thanh toán
router.put('/:id/pay', protect, staffOnly('orders'), async (req, res) => {
  const o = await Order.findByIdAndUpdate(req.params.id, { isPaid: true, paidAt: new Date() }, { new: true });
  res.json(o);
});

module.exports = router;
