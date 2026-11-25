const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    // Khách vãng lai (quét QR, không đăng nhập) thì user = null
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Mã bí mật để khách vãng lai xem/hủy đơn của chính mình
    trackToken: { type: String, index: true },
    // dine_in: gọi món tại bàn (quét QR) | delivery: giao tận nơi
    orderType: { type: String, enum: ['dine_in', 'delivery'], default: 'delivery' },
    table: { type: String, trim: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        image: String,
        price: Number,
        qty: Number,
      },
    ],
    shipping: {
      fullName: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      note: String,
    },
    paymentMethod: { type: String, enum: ['COD', 'VNPAY', 'MOMO'], default: 'COD' },
    isPaid: { type: Boolean, default: false },
    paidAt: Date,
    couponCode: String,
    subtotal: Number,
    discount: { type: Number, default: 0 },
    total: Number,
    // pending -> confirmed -> shipping -> delivered | cancelled
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
