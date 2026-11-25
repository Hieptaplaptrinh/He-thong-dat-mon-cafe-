import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

// Giỏ hàng lưu trong localStorage: [{ product: {_id,name,price,image,stock}, qty }]
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cart')) || [];
    } catch {
      return [];
    }
  });
  const [coupon, setCoupon] = useState(null); // { code, discount }

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(items));
  }, [items]);

  const add = (p, qty = 1) => {
    setCoupon(null);
    setItems((prev) => {
      const found = prev.find((i) => i.product._id === p._id);
      if (found)
        return prev.map((i) =>
          i.product._id === p._id ? { ...i, qty: Math.min(i.qty + qty, p.stock ?? 99) } : i
        );
      return [...prev, { product: { _id: p._id, name: p.name, price: p.price, image: p.image, stock: p.stock }, qty }];
    });
  };

  const setQty = (id, qty) => {
    setCoupon(null);
    setItems((prev) =>
      prev.map((i) => (i.product._id === id ? { ...i, qty: Math.max(1, Math.min(qty, i.product.stock ?? 99)) } : i))
    );
  };

  const remove = (id) => {
    setCoupon(null);
    setItems((prev) => prev.filter((i) => i.product._id !== id));
  };

  const clear = () => {
    setItems([]);
    setCoupon(null);
  };

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.product.price, 0);
  const discount = coupon?.discount || 0;
  const total = subtotal - discount;

  return (
    <CartContext.Provider value={{ items, add, setQty, remove, clear, count, subtotal, discount, total, coupon, setCoupon }}>
      {children}
    </CartContext.Provider>
  );
}
