import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import { useToast } from '../components/Toast.jsx';

export default function Products() {
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [price, setPrice] = useState({ min: sp.get('minPrice') || '', max: sp.get('maxPrice') || '' });
  const [toast, show] = useToast();

  const q = sp.get('q') || '';
  const category = sp.get('category') || '';
  const sort = sp.get('sort') || '';
  const flag = sp.get('flag') || '';
  const page = Number(sp.get('page') || 1);

  const update = (patch) => {
    const next = new URLSearchParams(sp);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in patch)) next.delete('page');
    setSp(next);
  };

  useEffect(() => { api('/categories').then(setCats).catch(() => {}); }, []);

  useEffect(() => {
    setLoading(true);
    api(`/products?${sp.toString()}&limit=12`)
      .then(setData)
      .catch(() => setData({ items: [], total: 0, pages: 1 }))
      .finally(() => setLoading(false));
  }, [sp]);

  const title = flag === 'new' ? 'Món mới' : flag === 'best' ? 'Bán chạy' : q ? `Kết quả cho "${q}"` : 'Tất cả sản phẩm';

  return (
    <div className="container">
      <div className="list-layout">
        <aside className="filters">
          <h4>Danh mục</h4>
          <label><input type="radio" style={{ width: 'auto' }} checked={!category} onChange={() => update({ category: '' })} /> Tất cả</label>
          {cats.map((c) => (
            <label key={c._id}>
              <input type="radio" style={{ width: 'auto' }} checked={category === c.slug} onChange={() => update({ category: c.slug })} /> {c.name}
            </label>
          ))}
          <h4>Khoảng giá (đ)</h4>
          <div className="price-row">
            <input type="number" placeholder="Từ" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value })} />
            <input type="number" placeholder="Đến" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value })} />
          </div>
          <button className="btn sm" style={{ marginTop: 8 }} onClick={() => update({ minPrice: price.min, maxPrice: price.max })}>Áp dụng</button>
          <button className="btn sm ghost" style={{ marginTop: 8, marginLeft: 6 }} onClick={() => { setPrice({ min: '', max: '' }); setSp({}); }}>Xóa lọc</button>
        </aside>

        <section>
          <div className="toolbar">
            <div>
              <h2 style={{ margin: 0 }}>{title}</h2>
              <span className="muted">{data.total} sản phẩm</span>
            </div>
            <select style={{ width: 200 }} value={sort} onChange={(e) => update({ sort: e.target.value })}>
              <option value="">Mới nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
              <option value="best">Bán chạy</option>
            </select>
          </div>

          {loading ? <p>Đang tải...</p> : data.items.length === 0 ? (
            <p className="muted">Không tìm thấy sản phẩm phù hợp.</p>
          ) : (
            <div className="grid">{data.items.map((p) => <ProductCard key={p._id} p={p} onToast={show} />)}</div>
          )}

          {data.pages > 1 && (
            <div className="pager">
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={n === page ? 'on' : ''} onClick={() => update({ page: String(n) })}>{n}</button>
              ))}
            </div>
          )}
        </section>
      </div>
      {toast}
    </div>
  );
}
