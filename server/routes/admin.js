const router = require('express').Router();
const ExcelJS = require('exceljs');
const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, staffOnly, adminOnly } = require('../middleware/auth');

const PERMS = ['products', 'orders', 'customers', 'coupons', 'categories', 'reports'];

// ---------- Dashboard ----------
// GET /api/admin/stats?period=day|month|year
router.get('/stats', protect, staffOnly('reports'), async (req, res) => {
  const period = req.query.period || 'day';
  const fmt = { day: '%Y-%m-%d', month: '%Y-%m', year: '%Y' }[period] || '%Y-%m-%d';
  const since = new Date();
  if (period === 'day') since.setDate(since.getDate() - 29);
  else if (period === 'month') since.setMonth(since.getMonth() - 11, 1);
  else since.setFullYear(since.getFullYear() - 4, 0, 1);
  since.setHours(0, 0, 0, 0);

  const valid = { status: { $ne: 'cancelled' } };
  const [revenueAgg, orders, customers, products, chart, best, statusAgg, newCustomers] = await Promise.all([
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Order.aggregate([
      { $match: { ...valid, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: fmt, date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Product.find().sort({ sold: -1 }).limit(5).select('name sold price image'),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.aggregate([
      { $match: { role: 'customer', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: fmt, date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  res.json({
    totals: { revenue: revenueAgg[0]?.total || 0, orders, customers, products },
    chart: chart.map((c) => ({ label: c._id, revenue: c.revenue, orders: c.orders })),
    bestSellers: best,
    ordersByStatus: Object.fromEntries(statusAgg.map((s) => [s._id, s.count])),
    newCustomers: newCustomers.map((c) => ({ label: c._id, count: c.count })),
  });
});

// Xuất báo cáo Excel
router.get('/report.xlsx', protect, staffOnly('reports'), async (req, res) => {
  const wb = new ExcelJS.Workbook();

  const ws1 = wb.addWorksheet('Đơn hàng');
  ws1.columns = [
    { header: 'Mã đơn', key: 'id', width: 28 },
    { header: 'Ngày', key: 'date', width: 20 },
    { header: 'Khách hàng', key: 'name', width: 24 },
    { header: 'Bàn', key: 'table', width: 8 },
    { header: 'Thanh toán', key: 'pay', width: 12 },
    { header: 'Trạng thái', key: 'status', width: 14 },
    { header: 'Tạm tính', key: 'subtotal', width: 14 },
    { header: 'Giảm giá', key: 'discount', width: 14 },
    { header: 'Tổng tiền', key: 'total', width: 14 },
  ];
  const orders = await Order.find().populate('user', 'name').sort({ createdAt: -1 });
  orders.forEach((o) =>
    ws1.addRow({
      id: String(o._id),
      date: o.createdAt.toLocaleString('vi-VN'),
      name: o.user?.name || o.shipping?.fullName || 'Khách vãng lai',
      table: o.table || '',
      pay: o.paymentMethod,
      status: o.status,
      subtotal: o.subtotal,
      discount: o.discount,
      total: o.total,
    })
  );
  ws1.getRow(1).font = { bold: true };

  const ws2 = wb.addWorksheet('Sản phẩm bán chạy');
  ws2.columns = [
    { header: 'Sản phẩm', key: 'name', width: 36 },
    { header: 'Giá', key: 'price', width: 14 },
    { header: 'Đã bán', key: 'sold', width: 10 },
    { header: 'Tồn kho', key: 'stock', width: 10 },
  ];
  (await Product.find().sort({ sold: -1 })).forEach((p) =>
    ws2.addRow({ name: p.name, price: p.price, sold: p.sold, stock: p.stock })
  );
  ws2.getRow(1).font = { bold: true };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=bao-cao.xlsx');
  await wb.xlsx.write(res);
  res.end();
});

// ---------- Khách hàng ----------
router.get('/customers', protect, staffOnly('customers'), async (req, res) => {
  const filter = { role: 'customer' };
  if (req.query.q) {
    const rx = new RegExp(req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  res.json(await User.find(filter).select('-password').sort({ createdAt: -1 }));
});

router.get('/customers/:id', protect, staffOnly('customers'), async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return res.status(404).json({ message: 'Không tìm thấy khách hàng' });
  const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 });
  res.json({ user, orders });
});

router.put('/customers/:id/lock', protect, staffOnly('customers'), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role !== 'customer') return res.status(404).json({ message: 'Không tìm thấy khách hàng' });
  user.isLocked = !user.isLocked;
  await user.save();
  res.json({ isLocked: user.isLocked });
});

// ---------- Nhân viên & phân quyền (chỉ Admin) ----------
router.get('/staff', protect, adminOnly, async (req, res) => {
  res.json({
    staff: await User.find({ role: { $in: ['admin', 'staff'] } }).select('-password').sort({ createdAt: 1 }),
    allPermissions: PERMS,
  });
});

router.post('/staff', protect, adminOnly, async (req, res) => {
  try {
    const { name, email, password, phone, role = 'staff', permissions = [] } = req.body;
    if (!['admin', 'staff'].includes(role)) return res.status(400).json({ message: 'Vai trò không hợp lệ' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email đã được sử dụng' });
    const u = await User.create({
      name, email, password, phone, role,
      permissions: permissions.filter((p) => PERMS.includes(p)),
    });
    res.status(201).json({ _id: u._id, name: u.name, email: u.email, role: u.role, permissions: u.permissions });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.put('/staff/:id', protect, adminOnly, async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u || u.role === 'customer') return res.status(404).json({ message: 'Không tìm thấy nhân viên' });
  const { name, phone, role, permissions, isLocked } = req.body;
  if (String(u._id) === String(req.user._id) && (role === 'staff' || isLocked))
    return res.status(400).json({ message: 'Không thể tự hạ quyền hoặc tự khóa chính mình' });
  if (name) u.name = name;
  if (phone !== undefined) u.phone = phone;
  if (['admin', 'staff'].includes(role)) u.role = role;
  if (Array.isArray(permissions)) u.permissions = permissions.filter((p) => PERMS.includes(p));
  if (typeof isLocked === 'boolean') u.isLocked = isLocked;
  await u.save();
  res.json({ _id: u._id, name: u.name, email: u.email, role: u.role, permissions: u.permissions, isLocked: u.isLocked });
});

module.exports = router;
