import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

// Tạo mã QR cho từng bàn. Khách quét -> mở  <địa chỉ web>/?table=<số bàn>
export default function AdminQR() {
  const [base, setBase] = useState(window.location.origin);
  const [names, setNames] = useState('1-10');
  const [cards, setCards] = useState([]);

  // Cho phép nhập "1-10" hoặc "A1, A2, VIP"
  const parseNames = (s) => {
    const m = s.trim().match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Number(m[1]), b = Number(m[2]);
      return Array.from({ length: Math.max(0, Math.min(b - a + 1, 100)) }, (_, i) => String(a + i));
    }
    return s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 100);
  };

  useEffect(() => {
    const url = base.replace(/\/+$/, '');
    Promise.all(
      parseNames(names).map(async (t) => {
        const link = `${url}/?table=${encodeURIComponent(t)}`;
        return { table: t, link, img: await QRCode.toDataURL(link, { width: 260, margin: 1 }) };
      })
    ).then(setCards);
  }, [base, names]);

  const isLocal = /localhost|127\.0\.0\.1/.test(base);

  return (
    <>
      <h1 className="no-print">QR đặt món tại bàn</h1>
      <div className="box no-print" style={{ marginBottom: 16 }}>
        <div className="form wide">
          <div className="full">
            <label>Địa chỉ website (khách quét sẽ mở địa chỉ này)</label>
            <input value={base} onChange={(e) => setBase(e.target.value)} placeholder="https://tenquan.com" />
            {isLocal && (
              <div className="error">
                Đang dùng localhost: điện thoại khách KHÔNG mở được. Khi thử trong mạng Wi-Fi, hãy nhập địa chỉ IP máy tính,
                ví dụ http://192.168.1.10:5173 (xem bằng lệnh ipconfig). Khi chạy thật, nhập tên miền của quán.
              </div>
            )}
          </div>
          <div>
            <label>Các bàn (ví dụ 1-10 hoặc A1, A2, VIP)</label>
            <input value={names} onChange={(e) => setNames(e.target.value)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'end' }}>
            <button type="button" className="btn" onClick={() => window.print()}>🖨 In tất cả mã QR</button>
          </div>
        </div>
      </div>

      <div className="qr-grid">
        {cards.map((c) => (
          <div className="qr-card" key={c.table}>
            <div className="qr-title">BÀN {c.table}</div>
            <img src={c.img} alt={`QR bàn ${c.table}`} />
            <div className="qr-sub">Quét mã để gọi món</div>
            <div className="qr-link no-print">{c.link}</div>
          </div>
        ))}
      </div>
    </>
  );
}
