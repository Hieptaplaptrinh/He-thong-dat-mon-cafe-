const router = require('express').Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const { protect, staffOnly } = require('../middleware/auth');

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

router.get('/', async (req, res) => {
  res.json(await Category.find().sort({ createdAt: 1 }));
});

router.post('/', protect, staffOnly('categories'), async (req, res) => {
  try {
    const { name, icon } = req.body;
    res.status(201).json(await Category.create({ name, icon, slug: slugify(name) }));
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.put('/:id', protect, staffOnly('categories'), async (req, res) => {
  try {
    const { name, icon } = req.body;
    const c = await Category.findByIdAndUpdate(
      req.params.id,
      { name, icon, slug: slugify(name) },
      { new: true }
    );
    res.json(c);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

router.delete('/:id', protect, staffOnly('categories'), async (req, res) => {
  if (await Product.exists({ category: req.params.id }))
    return res.status(400).json({ message: 'Danh mục đang có sản phẩm, hãy chuyển sản phẩm sang danh mục khác trước' });
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: 'Đã xóa danh mục' });
});

module.exports = router;
