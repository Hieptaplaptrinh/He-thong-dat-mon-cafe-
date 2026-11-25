import { useEffect, useState } from 'react';
import { api, download } from '../api.js';
import { money, STATUS_LABEL } from '../utils.js';

function Bars({ data, valueKey, fmt = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  if (!data.length) return <p className="muted">Chưa có dữ liệu.</p>;
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar" key={d.label} title={`${d.label}: ${fmt(d[valueKey])}`}>
          <div style={{ height: `${(d[valueKey] / max) * 80}%` }} />
          <span>{d.label.slice(-5)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [period, setPeriod] = useState('day');
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    setErr('');
    api(`/admin/stats?period=${period}`).then(setS).catch((e) => setErr(e.message));
  }, [period]);

  if (err) return <div className="error">{err}</div>;
  if (!s) return <p>Đang tải...</p>;

  const failed = s.ordersByStatus.cancelled || 0;
  const ok = s.ordersByStatus.delivered || 0;

  return (
    <>
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>Tổng quan</h1>
        <button className="btn sm" onClick={() => download('/admin/report.xlsx', 'bao-cao.xlsx').catch((e) => alert(e.message))}>⬇ Xuất báo cáo Excel</button>
      </div>

      <div className="stats">
        <div className="stat"><small>Tổng doanh thu (đơn đã giao)</small><b>{money(s.totals.revenue)}</b></div>
        <div className="stat"><small>Tổng đơn hàng</small><b>{s.totals.orders}</b></div>
        <div className="stat"><small>Tổng khách hàng</small><b>{s.totals.customers}</b></div>
        <div className="stat"><small>Tổng sản phẩm</small><b>{s.totals.products}</b></div>
        <div className="stat"><small>Đơn thành công / đã hủy</small><b>{ok} / {failed}</b></div>
      </div>

      <div className="tabs">
        {[['day', 'Theo ngày (30 ngày)'], ['month', 'Theo tháng (12 tháng)'], ['year', 'Theo năm']].map(([k, l]) => (
          <button key={k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{l}</button>
        ))}
      </div>

      <div className="box" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Doanh thu</h3>
        <Bars data={s.chart} valueKey="revenue" fmt={money} />
      </div>

      <div className="two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="box">
          <h3 style={{ marginTop: 0 }}>Sản phẩm bán chạy</h3>
          <table className="tbl"><tbody>
            {s.bestSellers.map((p) => <tr key={p._id}><td>{p.name}</td><td><b>{p.sold}</b> đã bán</td></tr>)}
          </tbody></table>
        </div>
        <div className="box">
          <h3 style={{ marginTop: 0 }}>Đơn hàng theo trạng thái</h3>
          <table className="tbl"><tbody>
            {Object.entries(STATUS_LABEL).map(([k, l]) => <tr key={k}><td><span className={`pill ${k}`}>{l}</span></td><td>{s.ordersByStatus[k] || 0}</td></tr>)}
          </tbody></table>
          <h3>Khách hàng mới</h3>
          <Bars data={s.newCustomers} valueKey="count" />
        </div>
      </div>
    </>
  );
}
