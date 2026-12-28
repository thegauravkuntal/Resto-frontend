import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

const SalesLineChart = ({ week }) => {
  const [active, setActive] = useState(null);
  const data = week || [];
  if (!data.length) return <div className="hz-panel-sub">No sales data</div>;

  const W = 720, H = 240;
  const L = 62, R = 20, T = 24, B = 36;
  const plotW = W - L - R;
  const plotH = H - T - B;
  const values = data.map((d) => Number(d.sales || 0));
  const maxV = Math.max(...values, 1000);
  const minV = Math.min(...values);
  const step = maxV >= 10000 ? 2000 : maxV >= 5000 ? 1000 : 500;
  const yMax = Math.ceil((maxV * 1.12) / step) * step;
  const yMin = Math.max(0, Math.floor((minV * 0.6) / step) * step);
  const span = Math.max(1, yMax - yMin);

  const pts = data.map((d, i) => ({
    x: L + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW),
    y: T + plotH - ((Number(d.sales || 0) - yMin) / span) * plotH,
    ...d,
  }));

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(T + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(T + plotH).toFixed(1)} Z`;
  const ticks = Array.from({ length: 5 }, (_, i) => yMin + (span / 4) * i);
  const shown = active !== null ? pts[active] : null;

  return (
    <div style={{ width: '100%', position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }} role="img" aria-label="Sales trend line chart">
        <defs>
          <linearGradient id="salesAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7A1F2B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#7A1F2B" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {ticks.map((t, i) => {
          const y = T + plotH - ((t - yMin) / span) * plotH;
          return (
            <g key={i}>
              <line x1={L} y1={y} x2={W - R} y2={y} stroke="#DCDCDC" strokeDasharray="4 4" strokeWidth="1" />
              <text x={L - 10} y={y + 4} textAnchor="end" fontSize="10" fill="#6F6F6F">{inr(Math.round(t))}</text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#salesAreaFill)" />
        <path d={linePath} fill="none" stroke="#7A1F2B" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />

        {shown && (
          <line x1={shown.x} y1={T} x2={shown.x} y2={T + plotH} stroke="#7A1F2B" strokeOpacity="0.4" strokeDasharray="4 4" strokeWidth="1" />
        )}

        {pts.map((p, i) => (
          <g key={p.date + i}>
            <circle
              cx={p.x} cy={p.y} r={active === i ? 6 : 4}
              fill={active === i ? '#E53935' : '#FFFFFF'}
              stroke="#7A1F2B" strokeWidth="2.5"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onClick={() => setActive(active === i ? null : i)}
            />
            <rect
              x={p.x - plotW / (data.length * 2)} y={T} width={plotW / data.length} height={plotH}
              fill="transparent"
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            />
            <text x={p.x} y={H - 10} textAnchor="middle" fontSize="11" fill="#6F6F6F" fontWeight="600">{p.date}</text>
          </g>
        ))}

        {shown && (
          <g>
            <rect x={Math.min(Math.max(shown.x - 54, L), W - R - 108)} y={Math.max(4, shown.y - 44)} width="108" height="30" rx="7" fill="#1A1A1A" />
            <text x={Math.min(Math.max(shown.x, L + 54), W - R - 54)} y={Math.max(23, shown.y - 24)} textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">
              {inr(shown.sales)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

const statusClass = (s) => {
  if (s === 'completed' || s === 'served' || s === 'paid') return 'badge-green';
  if (s === 'cancelled' || s === 'rejected') return 'badge-red';
  if (s === 'running' || s === 'preparing') return 'badge-yellow';
  return 'badge-blue';
};

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/dashboard/summary'), api.get('/orders')])
      .then(([summary, ord]) => {
        setD(summary.data);
        setOrders(Array.isArray(ord.data) ? ord.data : []);
      })
      .catch(() => setError('Unable to load dashboard data.'));
  }, []);

  if (error) return <div className="card card-body" style={{ textAlign: 'center', padding: 60 }}>{error}</div>;
  if (!d) return <div className="card card-body" style={{ textAlign: 'center', padding: 60 }}>Loading dashboard...</div>;

  const running = d.runningOrders;
  const lowStock = d.lowStock || [];
  const recent = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  const kpis = [
    { label: "Today's Sales", value: inr(d.todaySales) },
    { label: 'Running Orders', value: running },
    { label: 'Tables Occupied', value: `${d.tables.occupied} / ${d.tables.total}` },
    { label: 'Total Revenue', value: inr(d.totalRevenue) },
  ];
  const mini = [
    { label: "Today's Orders", value: d.todayCount },
    { label: 'Customers', value: d.customers },
    { label: 'Food Menu Items', value: d.menuItems },
    { label: 'Low Stock Items', value: lowStock.length },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Real-time stats for your restaurant — AIVENSYS Restrosoft</p>
        </div>
        <div className="header-actions">
          <Link className="btn" to="/pos">+ New Order (POS)</Link>
          <Link className="btn btn-secondary" to="/reports">View Reports</Link>
        </div>
      </div>

      <div className="stats-grid">
        {kpis.map((k) => (
          <div className="hz-panel dash-box" key={k.label}>
            <div className="hz-label">{k.label}</div>
            <div className="hz-value" style={{ marginTop: 10 }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="hz-panel dash-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
            <div>
              <div className="hz-panel-title">Sales Overview</div>
              <div className="hz-panel-sub">Last 7 days sales trend</div>
            </div>
            <div className="hz-legend">
              <span><i className="hz-dot" style={{ background: '#7A1F2B' }} /> Sales</span>
            </div>
          </div>
          <SalesLineChart week={d.week} />
        </div>

        <div className="hz-panel dash-box">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div className="hz-panel-title">Alert</div>
            <span className="badge badge-red">Low stock: {lowStock.length}</span>
          </div>
          {lowStock.length === 0 ? (
            <div className="hz-panel-sub">No low stock alerts. All items have sufficient stock.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lowStock.map((it) => (
                <div key={it._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-strong)' }}>{it.name}</div>
                    <div className="hz-panel-sub">Reorder level: {it.minStock} {it.unit}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, color: 'var(--danger-text)' }}>{it.stock} {it.unit}</div>
                    <div className="hz-panel-sub">left</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="hz-mini-row">
        {mini.map((x) => (
          <div className="hz-mini dash-box" key={x.label}>
            <div>
              <div className="hz-mini-val">{x.value}</div>
              <div className="hz-mini-label">{x.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="hz-panel dash-box" style={{ marginBottom: 20 }}>
        <div className="hz-panel-title" style={{ marginBottom: 14 }}>Recent Orders</div>
        {recent.length === 0 ? (
          <div className="hz-panel-sub">No orders yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Order</th><th>Type</th><th>Table</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o._id}>
                    <td><strong>#{o.orderNo || o._id.slice(-4)}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{o.type}</td>
                    <td>{o.tableName || '—'}</td>
                    <td>{inr(o.total)}</td>
                    <td><span className={`badge ${statusClass(o.status)}`} style={{ textTransform: 'capitalize' }}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="hz-panel dash-box">
        <div className="hz-panel-title">Quick Summary</div>
        <div className="hz-label" style={{ marginTop: 8 }}>
          {d.todayCount} orders today · {running} running · {d.tables.available} tables available · Revenue: {inr(d.totalRevenue)}
          {lowStock.length > 0 && ` · ${lowStock.length} low-stock alert(s)`}
        </div>
      </div>
    </div>
  );
}
