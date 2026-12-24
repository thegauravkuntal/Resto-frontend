import { useEffect, useState } from 'react';
import api from '../api';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

const TYPE_COLORS = {
  'dine-in': ['#34d399', '#0d9488'],
  'takeaway': ['#f59e0b', '#ea580c'],
  'delivery': ['#38bdf8', '#2563eb'],
  'online': ['#d946ef', '#9333ea'],
};

const Donut = ({ segments, total }) => {
  const sum = segments.reduce((s, x) => s + x.value, 0) || 1;
  const size = 160, stroke = 16;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--hz-track)" strokeWidth={stroke} />
        {segments.map((s) => {
          const len = (s.value / sum) * circ;
          const el = <circle key={s.label} cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={s.color} strokeWidth={stroke} strokeDasharray={`${len} ${circ - len}`}
            strokeDashoffset={-offset} strokeLinecap="round" />;
          offset += len;
          return el;
        })}
      </svg>
      <div className="hz-donut-center">
        <div className="hz-donut-total">{total}</div>
        <div className="hz-donut-cap">Orders</div>
      </div>
    </div>
  );
};

export default function Reports() {
  const [data, setData] = useState(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const load = () => {
    const q = new URLSearchParams();
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    api.get(`/dashboard/reports?${q}`).then(r => setData(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const typeEntries = data ? Object.entries(data.byType) : [];
  const typeTotal = typeEntries.reduce((s, [, v]) => s + Number(v || 0), 0);
  const typeSegments = typeEntries.map(([k, v]) => ({
    label: k,
    value: Number(v || 0),
    color: (TYPE_COLORS[k] || ['#34d399', '#0d9488'])[0],
  }));
  const topItems = data?.topItems || [];
  const maxItem = Math.max(...topItems.map(x => x.amount), 1);
  const barColors = ['hz-bar-emerald', 'hz-bar-sky', 'hz-bar-amber', 'hz-bar-purple', 'hz-bar-emerald', 'hz-bar-sky'];

  return (
    <div id="print-report">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports <span className="neon-text">&amp; Control</span></h1>
          <p className="page-sub">Sales summaries, tax, payment reports, item performance and day-end view.</p>
        </div>
        <div className="header-actions">
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <button className="btn" onClick={load}>Generate</button>
          <button className="btn btn-secondary" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      {!data ? <div className="hz-panel" style={{ textAlign: 'center', padding: 60 }}>Loading...</div> : <>
        <div className="stats-grid">
          <div className="hz-stat" style={{ animation: 'hzIn .5s ease 0s both' }}>
            <div className="hz-stat-glow hz-emerald" /><div className="hz-stat-orb" />
            <div className="hz-stat-inner">
              <div className="hz-stat-top"><div className="hz-icon hz-emerald">₹</div><span className="hz-live">▲ Total</span></div>
              <div className="hz-value">{inr(data.totalSales)}</div>
              <div className="hz-label">Total Sales · {data.orderCount} orders</div>
            </div>
          </div>
          <div className="hz-stat" style={{ animation: 'hzIn .5s ease .08s both' }}>
            <div className="hz-stat-glow hz-sky" /><div className="hz-stat-orb" />
            <div className="hz-stat-inner">
              <div className="hz-stat-top"><div className="hz-icon hz-sky">▤</div><span className="hz-live">▲ Avg</span></div>
              <div className="hz-value">{inr(data.avgBill)}</div>
              <div className="hz-label">Average Bill</div>
            </div>
          </div>
          <div className="hz-stat" style={{ animation: 'hzIn .5s ease .16s both' }}>
            <div className="hz-stat-glow hz-purple" /><div className="hz-stat-orb" />
            <div className="hz-stat-inner">
              <div className="hz-stat-top"><div className="hz-icon hz-purple">%</div><span className="hz-live">▲ Tax</span></div>
              <div className="hz-value">{inr(data.totalTax)}</div>
              <div className="hz-label">Tax Collected</div>
            </div>
          </div>
          <div className="hz-stat" style={{ animation: 'hzIn .5s ease .24s both' }}>
            <div className="hz-stat-glow hz-amber" /><div className="hz-stat-orb" />
            <div className="hz-stat-inner">
              <div className="hz-stat-top"><div className="hz-icon hz-amber">−</div><span className="hz-live">▲ Offers</span></div>
              <div className="hz-value">{inr(data.totalDiscount)}</div>
              <div className="hz-label">Discounts Given</div>
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="hz-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <div>
                <div className="hz-panel-title"><span style={{ color: '#d946ef' }}>▤</span> Top Selling Items</div>
                <div className="hz-panel-sub">Revenue by menu item in selected period</div>
              </div>
              <div className="hz-legend"><span><i className="hz-dot" style={{ background: '#34d399' }} /> Sales</span></div>
            </div>
            {topItems.length === 0 ? <div className="empty">No sales in this period</div> : (
              <div className="hz-bars">
                {topItems.slice(0, 8).map((it, i) => (
                  <div className="hz-bar-col" key={it.name} title={`${it.name}: ${inr(it.amount)} (${it.qty} sold)`}>
                    <div className="hz-bar-val">{inr(it.amount)}</div>
                    <div className={'hz-bar ' + barColors[i % barColors.length]}
                      style={{ height: `${Math.max(4, (it.amount / maxItem) * 100)}%` }} />
                    <div className="hz-bar-label" style={{ maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hz-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="hz-panel-title" style={{ alignSelf: 'flex-start', marginBottom: 14 }}>
              <span style={{ color: '#d946ef' }}>◉</span> Sales by Order Type
            </div>
            {typeEntries.length === 0 ? <div className="empty">No data</div> : (
              <div className="hz-donut-wrap">
                <Donut segments={typeSegments} total={inr(typeTotal)} />
                <div className="hz-legend" style={{ justifyContent: 'center', marginTop: 16 }}>
                  {typeEntries.map(([k, v]) => (
                    <div key={k} style={{ textAlign: 'center' }}>
                      <div style={{ color: (TYPE_COLORS[k] || ['#34d399'])[0], fontWeight: 800, fontSize: 18 }}>{inr(v)}</div>
                      <div style={{ textTransform: 'capitalize' }}>{k}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ width: '100%', borderTop: '1px solid var(--hz-border)', marginTop: 20, paddingTop: 16 }}>
              <div className="hz-panel-title" style={{ fontSize: 13, marginBottom: 10 }}>Payment Breakdown</div>
              <div className="chip-row">
                {Object.entries(data.byPayment || {}).length === 0 ? <span className="muted">No data</span> :
                  Object.entries(data.byPayment).map(([k, v]) =>
                    <span className="badge badge-green" key={k} style={{ textTransform: 'capitalize' }}>{k}: {inr(v)}</span>)}
              </div>
            </div>
          </div>
        </div>
      </>}
    </div>
  );
}
