const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Yêu cầu đăng nhập
exports.protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Bạn chưa đăng nhập' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'Tài khoản không tồn tại' });
    if (user.isLocked) return res.status(403).json({ message: 'Tài khoản đã bị khóa' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ' });
  }
};

// Đăng nhập là tuỳ chọn: có token hợp lệ thì gắn req.user, không có thì cho qua (khách vãng lai)
exports.optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && !user.isLocked) req.user = user;
  } catch {
    /* token hỏng thì coi như khách vãng lai */
  }
  next();
};

// Chỉ admin hoặc nhân viên; nhân viên cần có quyền `perm` (admin luôn được phép)
exports.staffOnly = (perm) => (req, res, next) => {
  const u = req.user;
  if (u.role === 'admin') return next();
  if (u.role === 'staff' && (!perm || u.permissions.includes(perm))) return next();
  res.status(403).json({ message: 'Bạn không có quyền thực hiện chức năng này' });
};

// Chỉ admin
exports.adminOnly = (req, res, next) => {
  if (req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Chỉ Admin mới được phép' });
};

exports.signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
