import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

const useCountUp = (end = 0, duration = 1100) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!end) { setN(0); return; }
    let raf; const start = Date.now();
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      setN(Math.floor((1 - Math.pow(1 - p, 3)) * end));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end, duration]);
  return n;
};

const StatCard = ({ icon, label, value, prefix = '', glow, delay }) => {
  const num = useCountUp(typeof value === 'number' ? value : 0);
  const display = typeof value === 'number' ? `${prefix}${num.toLocaleString('en-IN')}` : value;
  return (
    <div className="hz-stat" style={{ animation: `hzIn .5s ease ${delay}s both` }}>
      <div className={'hz-stat-glow ' + glow} />
      <div className="hz-stat-orb" />
      <div className="hz-stat-inner">
        <div className="hz-stat-top">
          <div className={'hz-icon ' + glow}>{icon}</div>
          <span className="hz-live">● Live</span>
        </div>
        <div className="hz-value">{display}</div>
        <div className="hz-label">{label}</div>
      </div>
    </div>
  );
};

const Donut = ({ segments }) => {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const size = 152, stroke = 15;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--hz-track)" strokeWidth={stroke} />
        {segments.map((s) => {
          const len = (s.value / total) * circ;
          const el = <circle key={s.label} cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={s.color} strokeWidth={stroke} strokeDasharray={`${len} ${circ - len}`}
            strokeDashoffset={-offset} strokeLinecap="round" />;
          offset += len;
          return el;
        })}
      </svg>
      <div className="hz-donut-center">
        <div className="hz-donut-total">{total}</div>
        <div className="hz-donut-cap">Total</div>
      </div>
    </div>
  );
};

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/dashboard/summary').then(r => setD(r.data)).catch(() => {}); }, []);

  if (!d) return <div className="card card-body" style={{ textAlign: 'center', padding: 60 }}>Loading dashboard...</div>;

  const maxSale = Math.max(...d.week.map(x => x.sales), 1);
  const barColors = ['hz-bar-amber', 'hz-bar-sky', 'hz-bar-purple', 'hz-bar-emerald', 'hz-bar-amber', 'hz-bar-sky', 'hz-bar-emerald'];
  const running = d.runningOrders;
  const completedToday = Math.max(0, d.todayCount - running);
  const segments = [
    { label: 'Running', value: running, color: '#D8B07A' },
    { label: 'Completed', value: completedToday, color: '#8B5A3C' },
    { label: 'Occupied Tables', value: d.tables.occupied, color: '#D2A97A' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard <span className="neon-text">Overview</span></h1>
          <p className="page-sub">Real-time stats for your restaurant — AIVENSYS Restrosoft</p>
        </div>
        <div className="header-actions">
          <Link className="btn" to="/pos">+ New Order (POS)</Link>
          <Link className="btn btn-secondary" to="/reports">View Reports</Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard icon="₹" label="Today's Sales" value={d.todaySales} prefix="₹" glow="hz-emerald" delay={0} />
        <StatCard icon="🧾" label="Running Orders" value={running} glow="hz-sky" delay={0.08} />
        <StatCard icon="▦" label="Tables Occupied" value={`${d.tables.occupied} / ${d.tables.total}`} glow="hz-purple" delay={0.16} />
        <StatCard icon="↗" label="Total Revenue" value={d.totalRevenue} prefix="₹" glow="hz-amber" delay={0.24} />
      </div>

      <div className="grid-2">
        <div className="hz-panel">
          <div className="hz-panel-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
            <div>
              <div className="hz-panel-title"><span style={{ color: '#8B5A3C' }}>◔</span> Sales Overview</div>
              <div className="hz-panel-sub">Last 7 days revenue</div>
            </div>
            <div className="hz-legend">
              <span><i className="hz-dot" style={{ background: '#8B5A3C' }} /> Sales</span>
              <span><i className="hz-dot" style={{ background: '#D2A97A' }} /> Live</span>
            </div>
          </div>
          <div className="hz-bars">
            {d.week.map((day, i) => (
              <div className="hz-bar-col" key={day.date}>
                <div className="hz-bar-val">{day.sales ? inr(day.sales) : '—'}</div>
                <div className={'hz-bar ' + barColors[i]} style={{ height: `${Math.max(4, (day.sales / maxSale) * 100)}%` }} />
                <div className="hz-bar-label">{day.date}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="hz-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="hz-panel-title" style={{ alignSelf: 'flex-start', marginBottom: 14 }}><span style={{ color: '#8B5A3C' }}>◕</span> Order Status</div>
          <div className="hz-donut-wrap">
            <Donut segments={segments} />
            <div className="hz-legend" style={{ justifyContent: 'center', marginTop: 16 }}>
              <div style={{ textAlign: 'center' }}><div style={{ color: '#D8B07A', fontWeight: 800, fontSize: 18 }}>{running}</div><div>Running</div></div>
              <div style={{ textAlign: 'center' }}><div style={{ color: '#8B5A3C', fontWeight: 800, fontSize: 18 }}>{completedToday}</div><div>Completed</div></div>
              <div style={{ textAlign: 'center' }}><div style={{ color: '#D2A97A', fontWeight: 800, fontSize: 18 }}>{d.tables.occupied}</div><div>Tables</div></div>
            </div>
          </div>
        </div>
      </div>

      <div className="hz-mini-row">
        {[
          { icon: '🧾', label: "Today's Orders", value: d.todayCount, cls: 'hz-sky' },
          { icon: '👤', label: 'Customers', value: d.customers, cls: 'hz-purple' },
          { icon: '☰', label: 'Food Menu Items', value: d.menuItems, cls: 'hz-emerald' },
          { icon: '📦', label: 'Low Stock Items', value: d.lowStock.length, cls: 'hz-amber' },
        ].map((x, i) => <div className="hz-mini" key={x.label} style={{ animation: `hzIn .4s ease ${0.55 + i * 0.08}s both` }}>
          <div className={'hz-icon hz-icon-lg ' + x.cls}>{x.icon}</div>
          <div><div className="hz-mini-val">{x.value}</div><div className="hz-mini-label">{x.label}</div></div>
        </div>)}
      </div>

      <div className="hz-banner">
        <div className="hz-banner-orb" style={{ background: '#8B5A3C', opacity: 0.25, top: -60, right: -30 }} />
        <div className="hz-banner-orb" style={{ background: '#D2A97A', opacity: 0.22, bottom: -70, left: -30 }} />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div className="hz-icon hz-icon-lg hz-emerald">✦</div>
          <div>
            <div className="hz-panel-title">Quick Summary</div>
            <div className="hz-label" style={{ marginTop: 4 }}>
              {d.todayCount} orders today · {running} running · {d.tables.available} tables available · Revenue: {inr(d.totalRevenue)}
              {d.lowStock.length > 0 && ` · ${d.lowStock.length} low-stock alert(s)`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

