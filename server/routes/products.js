const router = require('express').Router();
const Product = require('../models/Product');
const Category = require('../models/Category');
const Review = require('../models/Review');
const Order = require('../models/Order');
const { protect, staffOnly } = require('../middleware/auth');

// Danh sách + tìm kiếm + lọc + sắp xếp
// GET /api/products?q=&category=<id|slug>&minPrice=&maxPrice=&sort=price_asc|price_desc|newest|best&flag=new|best&page=&limit=
router.get('/', async (req, res) => {
  try {
    const { q, category, minPrice, maxPrice, sort, flag, page = 1, limit = 12 } = req.query;
    const filter = { isHidden: false };
    if (q) filter.name = { $regex: q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (category) {
      let cat = null;
      if (/^[a-f\d]{24}$/i.test(category)) cat = await Category.findById(category);
      else cat = await Category.findOne({ slug: category });
      filter.category = cat ? cat._id : null;
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    if (flag === 'new') filter.isNewItem = true;

    let sortBy = { createdAt: -1 };
    if (sort === 'price_asc') sortBy = { price: 1 };
    else if (sort === 'price_desc') sortBy = { price: -1 };
    else if (sort === 'best' || flag === 'best') sortBy = { sold: -1 };

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Product.find(filter).populate('category', 'name slug').sort(sortBy).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter),
    ]);
    res.json({ items, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Admin: xem cả sản phẩm đang ẩn
router.get('/admin/all', protect, staffOnly('products'), async (req, res) => {
  const items = await Product.find().populate('category', 'name').sort({ createdAt: -1 });
  res.json(items);
});

router.get('/:id', async (req, res) => {
  try {
    const p = await Product.findById(req.params.id).populate('category', 'name slug');
    if (!p || p.isHidden) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    res.json(p);
  } catch {
    res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  }
});

// ----- Đánh giá -----
router.get('/:id/reviews', async (req, res) => {
  const list = await Review.find({ product: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
  res.json(list);
});

// Chỉ khách đã mua (đơn đã giao) mới được đánh giá
router.post('/:id/reviews', protect, async (req, res) => {
  const { rating, comment } = req.body;
  const bought = await Order.exists({
    user: req.user._id,
    status: 'delivered',
    'items.product': req.params.id,
  });
  if (!bought) return res.status(403).json({ message: 'Chỉ khách đã mua sản phẩm mới được đánh giá' });
  try {
    await Review.findOneAndUpdate(
      { product: req.params.id, user: req.user._id },
      { rating, comment },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    const all = await Review.find({ product: req.params.id });
    const avg = all.reduce((s, r) => s + r.rating, 0) / all.length;
    await Product.findByIdAndUpdate(req.params.id, {
      ratingAvg: Math.round(avg * 10) / 10,
      ratingCount: all.length,
    });
    res.status(201).json({ message: 'Cảm ơn bạn đã đánh giá' });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// ----- Admin CRUD -----
router.post('/', protect, staffOnly('products'), async (req, res) => {
  try {
    res.status(201).json(await Product.create(req.body));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.put('/:id', protect, staffOnly('products'), async (req, res) => {
  try {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    res.json(p);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete('/:id', protect, staffOnly('products'), async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Đã xóa sản phẩm' });
});

module.exports = router;
