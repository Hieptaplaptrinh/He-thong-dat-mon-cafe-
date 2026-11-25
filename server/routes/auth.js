const router = require('express').Router();
const crypto = require('crypto');
const User = require('../models/User');
const { protect, signToken } = require('../middleware/auth');

const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  permissions: u.permissions,
});

// Đăng ký
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Thiếu thông tin' });
    if (password.length < 6) return res.status(400).json({ message: 'Mật khẩu tối thiểu 6 ký tự' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email đã được sử dụng' });
    const user = await User.create({ name, email, password, phone });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Đăng nhập
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(400).json({ message: 'Email hoặc mật khẩu không đúng' });
    if (user.isLocked) return res.status(403).json({ message: 'Tài khoản đã bị khóa' });
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Quên mật khẩu: tạo token đặt lại.
// (Đồ án: trả token về luôn để thử nghiệm. Thực tế nên gửi qua email bằng nodemailer.)
router.post('/forgot-password', async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) return res.status(404).json({ message: 'Không tìm thấy email' });
  const token = crypto.randomBytes(20).toString('hex');
  user.resetToken = crypto.createHash('sha256').update(token).digest('hex');
  user.resetExpires = Date.now() + 15 * 60 * 1000;
  await user.save();
  res.json({ message: 'Đã tạo mã đặt lại mật khẩu (hiệu lực 15 phút)', resetToken: token });
});

router.post('/reset-password/:token', async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetToken: hashed, resetExpires: { $gt: Date.now() } });
  if (!user) return res.status(400).json({ message: 'Mã không hợp lệ hoặc đã hết hạn' });
  if (!req.body.password || req.body.password.length < 6)
    return res.status(400).json({ message: 'Mật khẩu tối thiểu 6 ký tự' });
  user.password = req.body.password;
  user.resetToken = undefined;
  user.resetExpires = undefined;
  await user.save();
  res.json({ message: 'Đổi mật khẩu thành công' });
});

// Thông tin cá nhân
router.get('/me', protect, (req, res) => res.json(req.user));

router.put('/me', protect, async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json(publicUser(req.user));
});

router.put('/password', protect, async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!(await user.matchPassword(req.body.oldPassword)))
    return res.status(400).json({ message: 'Mật khẩu cũ không đúng' });
  if (!req.body.newPassword || req.body.newPassword.length < 6)
    return res.status(400).json({ message: 'Mật khẩu mới tối thiểu 6 ký tự' });
  user.password = req.body.newPassword;
  await user.save();
  res.json({ message: 'Đổi mật khẩu thành công' });
});

// Địa chỉ giao hàng
router.post('/addresses', protect, async (req, res) => {
  if (req.body.isDefault) req.user.addresses.forEach((a) => (a.isDefault = false));
  req.user.addresses.push(req.body);
  await req.user.save();
  res.status(201).json(req.user.addresses);
});

router.put('/addresses/:id', protect, async (req, res) => {
  const addr = req.user.addresses.id(req.params.id);
  if (!addr) return res.status(404).json({ message: 'Không tìm thấy địa chỉ' });
  if (req.body.isDefault) req.user.addresses.forEach((a) => (a.isDefault = false));
  Object.assign(addr, req.body);
  await req.user.save();
  res.json(req.user.addresses);
});

router.delete('/addresses/:id', protect, async (req, res) => {
  req.user.addresses.pull(req.params.id);
  await req.user.save();
  res.json(req.user.addresses);
});

// Yêu thích
router.get('/wishlist', protect, async (req, res) => {
  const u = await User.findById(req.user._id).populate('wishlist');
  res.json(u.wishlist.filter((p) => !p.isHidden));
});

router.post('/wishlist/:productId', protect, async (req, res) => {
  const id = req.params.productId;
  const has = req.user.wishlist.some((p) => String(p) === id);
  if (has) req.user.wishlist.pull(id);
  else req.user.wishlist.push(id);
  await req.user.save();
  res.json({ wishlist: req.user.wishlist, added: !has });
});

module.exports = router;
