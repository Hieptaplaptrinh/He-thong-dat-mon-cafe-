// Chạy: npm run seed  (xóa dữ liệu cũ và tạo dữ liệu mẫu)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Coupon = require('./models/Coupon');
const Order = require('./models/Order');
const Review = require('./models/Review');

const cats = [
  ['Cà Phê', 'ca-phe'],
  ['Trà', 'tra'],
  ['Freeze', 'freeze'],
  ['PhinĐI', 'phindi'],
  ['Bánh Mì Que', 'banh-mi-que'],
  ['Bánh Ngọt', 'banh-ngot'],
  ['Thức Uống Khác', 'thuc-uong-khac'],
  ['MatchaĐI', 'matchadi'],
];

// [tên, giá, slug danh mục, món mới?, đã bán]
const prods = [
  ['Latte Sữa Yến Mạch', 55000, 'ca-phe', true, 120],
  ['Cappuccino Sữa Yến Mạch', 55000, 'ca-phe', true, 98],
  ['Americano', 39000, 'ca-phe', false, 240],
  ['Bạc Xỉu', 35000, 'ca-phe', false, 310],
  ['PhinĐI Hạnh Nhân Sữa Yến Mạch', 45000, 'phindi', true, 75],
  ['PhinĐI Kem Sữa Yến Mạch', 45000, 'phindi', true, 80],
  ['PhinĐI Choco Sữa Yến Mạch', 45000, 'phindi', true, 64],
  ['PhinĐI Đen Đá', 29000, 'phindi', false, 420],
  ['Trà Sen Vàng', 45000, 'tra', false, 150],
  ['Trà Thanh Đào', 45000, 'tra', false, 130],
  ['Freeze Trà Xanh', 59000, 'freeze', false, 210],
  ['Cookies & Cream Freeze', 59000, 'freeze', false, 180],
  ['MatchaĐI Latte Dâu Tây', 59000, 'matchadi', true, 55],
  ['MatchaĐI Đá Xay', 55000, 'matchadi', false, 90],
  ['Bánh Mì Que Pate', 19000, 'banh-mi-que', false, 260],
  ['Bánh Mì Que Gà Phô Mai', 25000, 'banh-mi-que', false, 140],
  ['Bánh Kem Hương Dâu', 45000, 'banh-ngot', true, 40],
  ['Bánh Kem Tiramisu', 45000, 'banh-ngot', true, 52],
  ['Bánh Su Kem Leng Keng', 35000, 'banh-ngot', true, 70],
  ['Chocolate Đá', 49000, 'thuc-uong-khac', false, 85],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Category, Product, Coupon, Order, Review].map((m) => m.deleteMany({})));

  const categories = await Category.insertMany(cats.map(([name, slug]) => ({ name, slug })));
  const bySlug = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  await Product.insertMany(
    prods.map(([name, price, cat, isNewItem, sold]) => ({
      name,
      price,
      category: bySlug[cat],
      isNewItem,
      sold,
      stock: 100,
      description: `${name} - thức uống/món ăn đặc trưng của cửa hàng. Thay mô tả này bằng nội dung thật của bạn.`,
      image: '', // dán đường dẫn ảnh vào đây hoặc cập nhật trong trang Admin
    }))
  );

  // Tài khoản mẫu (đổi mật khẩu khi triển khai thật)
  await User.create([
    { name: 'Quản trị viên', email: 'admin@highlands.test', password: 'admin123', role: 'admin' },
    {
      name: 'Nhân viên bán hàng',
      email: 'staff@highlands.test',
      password: 'staff123',
      role: 'staff',
      permissions: ['orders', 'products'],
    },
    { name: 'Khách hàng mẫu', email: 'khach@highlands.test', password: 'khach123', phone: '0900000000' },
  ]);

  const end = new Date();
  end.setMonth(end.getMonth() + 3);
  await Coupon.create([
    { code: 'WELCOME10', type: 'percent', value: 10, minOrder: 50000, quantity: 100, endDate: end },
    { code: 'GIAM20K', type: 'fixed', value: 20000, minOrder: 100000, quantity: 50, endDate: end },
  ]);

  console.log('Đã tạo dữ liệu mẫu.');
  console.log('Admin:  admin@highlands.test / admin123');
  console.log('Nhân viên: staff@highlands.test / staff123');
  console.log('Khách:  khach@highlands.test / khach123');
  await mongoose.disconnect();
})();
