const router = require('express').Router();
const Coupon = require('../models/Coupon');
const { protect, staffOnly } = require('../middleware/auth');

// Tính giảm giá (dùng chung với orders)
async function validateCoupon(code, subtotal) {
  const c = await Coupon.findOne({ code: String(code || '').toUpperCase() });
  const now = new Date();
  if (!c || !c.isActive) throw new Error('Mã giảm giá không hợp lệ');
  if (now < c.startDate || now > c.endDate) throw new Error('Mã giảm giá đã hết hạn hoặc chưa đến thời gian áp dụng');
  if (c.used >= c.quantity) throw new Error('Mã giảm giá đã hết lượt sử dụng');
  if (subtotal < c.minOrder) throw new Error(`Đơn hàng tối thiểu ${c.minOrder.toLocaleString('vi-VN')}đ`);
  const discount = c.type === 'percent' ? Math.round((subtotal * c.value) / 100) : c.value;
  return { coupon: c, discount: Math.min(discount, subtotal) };
}
router.validateCoupon = validateCoupon;

// Khách xem các mã đang khả dụng
router.get('/available', async (req, res) => {
  const now = new Date();
  const list = await Coupon.find({
    isActive: true,
    startDate: { $lte: now },
    endDate: { $gte: now },
    $expr: { $lt: ['$used', '$quantity'] },
  }).select('-used');
  res.json(list);
});

// Khách áp mã (không cần đăng nhập)
router.post('/apply', async (req, res) => {
  try {
    const { discount, coupon } = await validateCoupon(req.body.code, Number(req.body.subtotal));
    res.json({ code: coupon.code, discount });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Admin CRUD
router.get('/', protect, staffOnly('coupons'), async (req, res) => {
  res.json(await Coupon.find().sort({ createdAt: -1 }));
});

router.post('/', protect, staffOnly('coupons'), async (req, res) => {
  try {
    res.status(201).json(await Coupon.create(req.body));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.put('/:id', protect, staffOnly('coupons'), async (req, res) => {
  try {
    res.json(await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete('/:id', protect, staffOnly('coupons'), async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ message: 'Đã xóa mã giảm giá' });
});

module.exports = router;
